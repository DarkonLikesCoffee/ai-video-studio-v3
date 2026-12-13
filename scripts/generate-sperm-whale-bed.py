#!/usr/bin/env python3
"""Generate a calm, original underwater ambient bed (no percussion)."""
import argparse, math, random, struct, wave
from pathlib import Path

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,default=Path("public/audio/sperm-whale-underwater-bed.wav"))
    parser.add_argument("--duration",type=float,default=58.0)
    args=parser.parse_args()
    sr=44100
    total=int(sr*max(1,args.duration))
    rng=random.Random(20261213)
    # Slowly evolving low-pass-like noise plus soft harmonic pads and sparse bubbles.
    bubble_starts={}
    for _ in range(int(args.duration*1.8)):
        start=rng.randrange(total)
        length=rng.randrange(int(.08*sr),int(.24*sr))
        freq=rng.uniform(520,1150)
        bubble_starts.setdefault(start,[]).append((length,freq))
    active_bubbles=[]
    args.output.parent.mkdir(parents=True,exist_ok=True)
    with wave.open(str(args.output),"wb") as out:
        out.setnchannels(2);out.setsampwidth(2);out.setframerate(sr)
        chunk=4096
        for offset in range(0,total,chunk):
            frames=min(chunk,total-offset)
            data=bytearray()
            for j in range(frames):
                n=offset+j;t=n/sr
                swell=.55+.45*math.sin(2*math.pi*t/23)
                pad=(math.sin(2*math.pi*55*t)+.55*math.sin(2*math.pi*82.41*t+.6)+.32*math.sin(2*math.pi*110*t+1.1)+.18*math.sin(2*math.pi*164.81*t+.3))*0.075
                shimmer=(math.sin(2*math.pi*(220+7*math.sin(t/8))*t)+.5*math.sin(2*math.pi*330*t+.4))*0.012
                noise=(rng.random()*2-1)*.012
                if n in bubble_starts:
                    active_bubbles.extend((n,length,freq) for length,freq in bubble_starts[n])
                active_bubbles=[item for item in active_bubbles if n-item[0] < item[1]]
                bubble=0.0
                for start,length,freq in active_bubbles:
                    rel=n-start
                    q=rel/sr
                    env=math.sin(math.pi*rel/length)**2
                    bubble+=math.sin(2*math.pi*(freq-180*q)*q)*env*.025
                value=math.tanh((pad*swell+shimmer+noise+bubble)*1.6)*.42
                left=int(max(-1,min(1,value))*32767)
                right=int(max(-1,min(1,value*.97))*32767)
                data.extend(struct.pack("<hh",left,right))
            out.writeframesraw(data)
    print(f"Generated calm underwater bed: {args.output} ({args.duration:.1f}s)")
if __name__=="__main__":main()
