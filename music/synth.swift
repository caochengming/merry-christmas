import AVFoundation
struct T:Decodable{let program:UInt8;let gain:Float;let pan:Float;let ev:[[Double]]}
let ts=try JSONDecoder().decode([T].self,from:Data(contentsOf:URL(fileURLWithPath:"score.json")))
let sr=48000.0,total=154.25083612040135
let fmt=AVAudioFormat(standardFormatWithSampleRate:sr,channels:2)!
let e=AVAudioEngine();let rv=AVAudioUnitReverb();rv.loadFactoryPreset(.mediumHall);rv.wetDryMix=26
let mix=AVAudioMixerNode();e.attach(rv);e.attach(mix)
e.connect(mix,to:rv,format:fmt);e.connect(rv,to:e.mainMixerNode,format:fmt)
try e.enableManualRenderingMode(.offline,format:fmt,maximumFrameCount:4096)
var ss:[AVAudioUnitSampler]=[]
for t in ts{let s=AVAudioUnitSampler();e.attach(s);e.connect(s,to:mix,format:fmt);ss.append(s);s.volume=t.gain;s.pan=t.pan}
try e.start()
let dls=URL(fileURLWithPath:"/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls")
for(i,t) in ts.enumerated(){try ss[i].loadSoundBankInstrument(at:dls,program:t.program==128 ? 0:t.program,bankMSB:t.program==128 ? 0x78:0x79,bankLSB:0)}
var q:[(Int,Int,Int,UInt8,UInt8)]=[]
for(i,t) in ts.enumerated(){for x in t.ev{q.append((Int(x[0]*sr),1,i,UInt8(x[2]),UInt8(x[3])));q.append((Int((x[0]+x[1])*sr),0,i,UInt8(x[2]),0))}}
q.sort{($0.0,$0.1)<($1.0,$1.1)}
let f=try AVAudioFile(forWriting:URL(fileURLWithPath:"raw.wav"),settings:[AVFormatIDKey:kAudioFormatLinearPCM,AVSampleRateKey:sr,AVNumberOfChannelsKey:2,AVLinearPCMBitDepthKey:16,AVLinearPCMIsFloatKey:false])
let buf=AVAudioPCMBuffer(pcmFormat:fmt,frameCapacity:4096)!
var pos=0,k=0;let end=Int(total*sr)
while pos<end{
 while k<q.count&&q[k].0<=pos{let x=q[k];if x.1==1{ss[x.2].startNote(x.3,withVelocity:x.4,onChannel:0)}else{ss[x.2].stopNote(x.3,onChannel:0)};k+=1}
 var n=min(256,end-pos);if k<q.count{n=min(n,max(1,q[k].0-pos))}
 if try e.renderOffline(AVAudioFrameCount(n),to:buf) == .success{try f.write(from:buf)}
 pos+=n}
