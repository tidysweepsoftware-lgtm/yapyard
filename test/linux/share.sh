python3 - <<P
import wave,struct,math
for f in (440,3000):
    w=wave.open('/tmp/way%d.wav'%f,'w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000);w.writeframes(b''.join(struct.pack('<h',int(9000*math.sin(2*math.pi*f*i/48000))) for i in range(48000*300)));w.close()
P
rm -f /tmp/micpipe; pactl load-module module-pipe-source source_name=mic file=/tmp/micpipe format=s16le rate=48000 channels=1 source_properties=device.description=TestMic; sleep 1; pactl set-default-source mic; pactl set-default-sink speakers
(while :; do tail -c +45 /tmp/way3000.wav; done > /tmp/micpipe) & Q=$!; paplay -d speakers /tmp/way440.wav & P=$!; cd /home/tester/yapyard-dev; timeout 240 node test/linux-share.mjs ${1:--} 2>&1 | cut -c1-900; sleep 2; echo "left:"; pactl list short sources; kill $P $Q
