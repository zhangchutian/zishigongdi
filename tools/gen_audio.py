"""按 manifest 用 edge-tts 并发合成离线语音包。

由 tools/gen-audio.mjs 调用，不要直接跑（manifest 是临时的）。

并发的原因：对 speech.platform.bing.com 的单次请求是纯 I/O 等待，
串行时每条要 10–30 秒；6 路并发能把这部分时间压到接近 1/6。
"""
import asyncio
import json
import os
import sys

import edge_tts

# 默认是温柔女声；想要更像小朋友的童声，换成这几个再跑（都是 edge-tts 的免费声音）：
#   zh-CN-XiaoshuangNeural   儿童故事腔，最"小孩"
#   zh-CN-XiaoyiNeural       温柔少女，比 Xiaoxiao 更轻
#   zh-CN-XiaoxiaoNeural     温柔女声（默认）
VOICE = sys.argv[2] if len(sys.argv) > 2 else "zh-CN-XiaoxiaoNeural"
# 语速别调太快也别太慢：主包 2 MB 上限，-10% 会到 2.05 MB，装不下
RATE = sys.argv[3] if len(sys.argv) > 3 else "+10%"
CONCURRENCY = 6
RETRIES = 4

stats = {"ok": 0, "skip": 0, "bytes": 0}
fails = []
lock = asyncio.Lock()
done = 0


async def one(job, out_dir):
    dst = os.path.join(out_dir, job["key"] + ".mp3")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if os.path.exists(dst) and os.path.getsize(dst) > 500:
        return ("skip", os.path.getsize(dst))

    last = None
    for attempt in range(RETRIES):
        try:
            c = edge_tts.Communicate(job["text"], VOICE, rate=RATE)
            await c.save(dst)
            size = os.path.getsize(dst)
            if size < 500:
                raise RuntimeError("文件太小 %d B" % size)
            return ("ok", size)
        except Exception as e:
            last = e
            # 半截文件不能留，否则下次会被当成"已生成"
            try:
                if os.path.exists(dst):
                    os.remove(dst)
            except OSError:
                pass
            await asyncio.sleep(1.0 * (attempt + 1))
    raise RuntimeError("%s 失败: %s" % (job["key"], last))


async def worker(job, sem, out_dir, total):
    global done
    async with sem:
        try:
            st, size = await one(job, out_dir)
            async with lock:
                stats[st] += 1
                stats["bytes"] += size
        except Exception as e:
            async with lock:
                fails.append(str(e))
        finally:
            async with lock:
                done += 1
                if done % 20 == 0 or done == total:
                    print("  %d/%d …" % (done, total), flush=True)


async def main():
    manifest = json.load(open(sys.argv[1], encoding="utf-8"))
    out_dir = manifest["out"]
    jobs = manifest["jobs"]
    sem = asyncio.Semaphore(CONCURRENCY)
    await asyncio.gather(*[worker(j, sem, out_dir, len(jobs)) for j in jobs])

    print("新生成 %d 条，跳过 %d 条，合计 %.1f KB"
          % (stats["ok"], stats["skip"], stats["bytes"] / 1024))
    if fails:
        print("失败 %d 条：" % len(fails))
        for f in fails[:10]:
            print("  - " + f)
        sys.exit(1)


asyncio.run(main())
