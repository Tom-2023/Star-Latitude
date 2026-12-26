// Onyx Facility. Original sectional diagrams, not site coordinates. The
// three wings are alternatives; the selected contract controls the objectives.
// Reference list and route caveats are kept in docs/MISSIONS-1226.md.
(() => {
'use strict'
 // A template is stronger evidence than a reward or a descriptive sentence.
 // Compare whole fields, reject disagreement, and never try to infer from payout.
 // The UUIDs are additional catalog matches observed on 4.10.3. Some missions
 // have several regional IDs. The LIVE title keys and localized names take
 // precedence on updated clients and on phones with redacted contract IDs.
 const definitions=[
   ['personnel','P1M1','玛瑙人事档案','Onyx Personnel Files','593436a5-eff9-40b2-801a-6b0e31e3ce59'],
   ['engineering','P1M2','访问工程文档','Access Engineering Files','454b2e3a-c775-4ef0-b9e8-6bcd5aa9ca37'],
   ['research','P1M3','访问研究文档','Access Research Files','eb69f7e0-1355-4bfb-a5c6-0b0b107a4ac0'],
   ['engineering','P2M1','检索能量异常数据','Retrieve Energy Anomaly Data','a96c80a3-55ae-4d2a-8fbe-44e3da1342bf'],
   ['research','P2M2','检索安保数据','Retrieve Security Data','d3df40ab-bd0c-4614-85f3-fa742e3a585b'],
   ['research','P2M3','检索地震波数据','Retrieve Seismic Data','417aa5a1-e87e-4495-b694-5c9f83dd264b'],
   ['engineering','P2M4','能源用量数据','Power Usage Data','9583e420-a4ea-4183-8064-90684dc4afc7'],
   ['engineering','P2M1_Repeat','更新能量异常数据','Updated Energy Anomaly Data','3d0693fd-b4e4-4dc8-a42d-7e9acff7fd42'],
   ['research','P2M2_Repeat','更新安保数据','Updated Security Data','fe6ba414-1375-4442-816e-30c4fe36e6f1'],
   ['research','P2M3_Repeat','更新地震波数据','Updated Seismic Data','89376110-728c-40f1-b489-8ef4ff95e4f9'],
   ['engineering','P2M4_Repeat','更新能源用量数据','Updated Power Usage Data','80dd4f7d-b3f4-46dd-ae44-ce679e0705df'],
   ['dual','P3M1','海伯利安项目','Project Hyperion','ff1673f2-fa07-47b8-8d3f-2a1435dc9279'],
   ['dual','P3Repeat','实验复现','Experiment Replication','bbb52b26-4a27-4afa-aac5-9299fde95dbf'],
   ['research','ItemGathering_ASD','实验室样本','Lab Sample','f4c7498d-bd4e-4b15-a3ff-660d6270cb8b'],
   ['yormandi','RAIN_CollectResources_YormandiEyes','获得约曼迪之眼','Obtain Yormandi Eyes'],
   ['engineering','bhg_bounty_title_ASD_Engineering_001','工程翼楼赏金','Engineering bounty'],
   ['research','bhg_bounty_title_ASD_Research_001','研究翼楼赏金','Research bounty']
 ]
 const find=new Map()
 const fold=value=>String(value??'').normalize('NFKC').trim().toLowerCase()
 const titleKey=value=>fold(value).replace(/^@/,'').replace(/,p$/,'').replace(/\s*:\s*/g,':').replace(/\s+/g,' ')
 for(const row of definitions){
   const [route,key,zh,en,uuid]=row
   const add=(...keys)=>keys.forEach(k=>find.set(titleKey(k),row))
   if(uuid)add(uuid)
   if(key.startsWith('bhg_')){add(key);continue}
   if(route==='yormandi'){add(key,key+'_Title_001',zh,en);continue}
   const name=key==='ItemGathering_ASD'?key:'Hockrow_FacilityDelve_'+key
   add(name,name+'_title','约里特卷宗：'+zh,'Jorrit Dossier: '+en)
   if(key.startsWith('P1'))add('Jorrit Files: '+en)
   if(route==='dual')add(key==='P3M1'?'Facility_Delve_P3MM_Intro':'Facility_Delve_P3MM_Repeat')
 }
 function byTitle(value){
   const raw=fold(value).slice(0,512).replace(/<em\d+>[^<]{1,52}<\/em\d+>/gi,part=>/\[蓝图\]|\[bp\]|\[blueprint\]|\d+\s*rep/i.test(part)?'':part)
     .replace(/<[^>]{1,48}>/g,'').replace(/\\n/g,'\n').trim()
     .replace(/(?:\s*(?:\[蓝图\]|【蓝图】|\[bp\]|\[blueprints?\]|\d+\s*rep))+$/ig,'').trim()
   // Bounty titles contain a variable pilot/site on line one. Only the
   // exact second-line wing label is enough to distinguish these.
   const bounty=/^(?:已验证赏金|verified bounty)\s*:[^\n]{1,192}\s+\[(?:玛瑙设施赏金\s*-\s*(工程|研究)翼楼|(?:onyx facility|asd) bounty\s*-\s*(engineering|research) wing)\]$/i.exec(raw)
   if(bounty)return find.get('bhg_bounty_title_asd_'+(bounty[1]==='工程'||bounty[2]==='engineering'?'engineering':'research')+'_001')
   return find.get(titleKey(raw))
 }
 function contractRow(c){
   if(!c||typeof c!=='object'||c.active===false||c.tracked===false||c.accepted===false||c.finished===true||c.completed===true)return
   if(/^(cancelled|canceled|failed|abandoned|completed|offered|expired|untracked)$/i.test(fold(c.status)))return
   const id=fold(c.id??c.contractId??c.contract_id)
   if((!id||/^[0-]+$/.test(id))&&c.tracked!==true)return
   if(Number(c.total)>0&&Number(c.completed)>=Number(c.total))return
   const detected=[byTitle(c.title),...[id,c.template,c.templateId,c.titleKey,c.contractTemplate,c.contractId].map(x=>find.get(titleKey(x)))].filter(Boolean)
   if(!detected.length||detected.some(r=>r[0]!==detected[0][0]))return
   return detected[0]
 }
 const match=contract=>contractRow(contract)?.[0]||''

 // The original guide (Nora Reed) is a fictional voice, not a canon NPC.
 // All times are seconds. The same IDs can be recorded once and reused.
 const speaker=['诺拉·里德','Nora Reed','#ffc789']
 const lines={
   D1:[5.47,"我是诺拉  马洛总算查到了  玛瑙底下还有一间实验室","Nora here. Mallor found it. A second lab, underneath Onyx."],
   D2:[4.64,"客户要的是海伯利安的实验结果  光拍张照片交不了差","Our client wants the Hyperion results. A photograph won’t do."],
   D3:[4.19,"这趟咱们得把约里特的实验亲手做一遍","We’re going to have to run Jorrit’s experiment ourselves."],
   D4:[5.5,"想做这场实验得有两组代码  两边都得跑","It takes two codes to run the experiment. You’ll need both wings."],
   M3:[5.66,"面朝前台  左手工程  右手研究","Face reception. Engineering’s on your left. Research is on your right."],
   E1:[5.53,"工程翼的正路早堵死了  从左边的岩洞绕过去","The main passage is blocked. The cave to your left gets you around it."],
   D5:[4.6,"工程这边拿反应物代码  先记好","Engineering has the reagent code. Make a note of it."],
   D6:[4.6,"催化剂代码在研究翼  这下知道为什么要跑两趟了吧","Research has the catalyst code. That’s why you need both."],
   R1:[4.96,"从地下四层进研究翼  有两个电梯井","Research starts four levels down. You’ll see two lift shafts."],
   R3:[4.6,"六层吊着架剜度战机  我想你不会错过的","There’s a Vanduul fighter hanging on six. Hard to miss."],
   R4:[5.14,"它左边就是 B 楼梯  能下到八层和九层","Stairwell B, on its left, takes you down to eight and nine."],
   R6:[5.18,"九层中庭有部直梯  坐回一层才能进 站点 B","From the atrium on nine, ride back up to one for Site B."],
   D7:[5.67,"到了 B 站点  过右边岗亭  坐尽头的货梯下去","Pass the guard booth on your right. Take the freight lift at the far end."],
   D8:[5.55,"货检站左边的横移梯能送你到主楼","The shuttle lift left of cargo inspection takes you to the main building."],
   D9:[6.6,"我知道你一路上看见不少按钮了  最后这几个照博士的日志来","You’ve seen plenty of buttons by now. For these last few, follow the doctor’s notes."],
   D10:[4.2,"结果传回来  马洛才有东西能拿去对证","Upload the results. Give Mallor something he can check."],
   Y10:[5.64,"我是诺拉  我要先告诉你一件事  临床那边看上了一种新材料","Nora here. The clinical team’s got a lead on a new medical material."],
   Y2:[5.08,"先别急着笑  他们要的是约曼迪的眼睛  还不止一只","Yes, I checked. They want Yormandi eyes. Plural."],
   Y3:[3.4,"带个靠得住的搭档  等会儿你就知道为什么了","Bring someone you trust. You’ll see why."],
   R2:[5.02,"走敞着的那个  先往下看一眼  落差可不小","Take the open one. Look down first. It’s quite a drop."],
   Y4:[4.6,"到了 B 站点走上栈道  找黑色护栏","At Site B, follow the walkway to the black rail."],
   Y5:[4.44,"下面那道岩坡通进洞里  咱们要找的东西就在深处","The rocks below lead into the cave. That’s where they live."],
   Y6:[6.71,"人齐了再开闸  要不你请来的帮手可就只能在门外加油了","Count heads before you cycle the lock. Anyone left outside can only cheer you on."],
   Y7:[4.2,"盯住那三个水池  它在哪儿沉下去  可不一定打哪儿上来","Three pools. It can surface in a different one."],
   Y8:[5.5,"分开照应  万一再冒出来一条  总得有人先看见","Cover each other. You’ll want some warning if a second one surfaces."],
   Y9:[5.68,"交货前再数一遍  这地方谁也不想为少一只再跑一趟","Count the samples before you leave. You don’t want to come back for one more."],
   P1:[5.1,"我是诺拉  霍克罗请咱们查个人  洛根·约里特博士","Nora here. Hockrow wants us to look into Dr. Logan Jorrit."],
   P2:[5.38,"他以前管着这间实验室  马洛在查他跟拉撒路事故的关系","He ran this lab. Mallor’s looking into a possible link to Lazarus."],
   P3:[3.52,"可咱们连他后来有没有回来过都没查实","We haven’t even confirmed he came back here."],
   P4:[5.31,"这趟信标用不了  最后一段得手飞  找大机库","The beacon’s out. Fly the last stretch yourself. Look for a large hangar."],
   M1:[3.85,"大厅中间那部电梯停了  正好拿它当路标","The dead lift in the lobby makes a good landmark."],
   M2:[5.47,"后头有三张医疗床  希望你只用得上这个路标","Three med beds behind it. Let’s hope directions are all you need."],
   P5:[4.86,"进研究实验室  帮我把人事终端上的记录翻一遍","I need you to check the personnel terminal in the research lab."],
   P6:[4.09,"先把他来没来这件事查清楚  其他的咱们回来再谈","Find out if he came back. We’ll take it from there."],
   H1:[5.26,"我是诺拉  约里特回来过  人事档案已经证实了这一点","Nora here. The personnel files put Jorrit back at Onyx."],
   H2:[4.2,"现在马洛想知道  他在工程区动过哪些文件","Mallor wants to know which engineering files he opened."],
   H3:[5.5,"找到最近的访问记录就行  咱们查的是他  修机器不另算钱","Just check those access records. I couldn’t get you paid for repairs."],
   H5:[5.65,"我是诺拉  工程那边的记录看过了  还是不知道约里特在找什么","Nora here. The engineering files didn’t tell us what Jorrit was looking for."],
   H6:[5.84,"我想看看他最近翻过哪些研究文档  也许能把这事串起来","I’d like to know which research files he opened. That might tie it together."],
   F1:[5.09,"研究实验室查完就收工  没必要再往下跑了","Once you’ve checked those files, head back. No need to go deeper."],
   N1:[5.35,"我是诺拉  去玛瑙之前咱们先把一件事说清楚","Nora here. Before you fly out to Onyx, let’s get one thing straight."],
   N2:[4.31,"这地方有好几处  先看清合约上写的是哪一处","There’s more than one site. Make sure you’ve got the right one."],
   O1:[4.95,"玛瑙里最容易走错的地方  反倒是进门的大厅","Oddly enough, most wrong turns at Onyx happen in the lobby."],
   O2:[4.3,"走对了楼翼  你能省下半趟路","Pick the right wing and you’ll save yourself a long walk."],
   E2:[4.6,"到了冷凝器往左出  控制室就在右手边","Keep left past the condensers. Control room’s on your right."],
   E3:[3.4,"再往里  过了燃料反应堆就是核心","The core’s just beyond the fuel reactor."],
   E4:[7.58,"辐射差不多半分钟来一次  听警报  别掐表","Radiation comes in pulses, roughly thirty seconds apart. Trust the alarm, not your watch."],
   E5:[4.65,"要是栈桥断了  看外圈的绿灯  从那儿修","If the gantry needs work, follow the green light around the rim."],
   R5:[5.47,"当心寇骈犬  它们可不管这地方关门多久了","Keep an ear out for Kopions. Nobody told them the place was closed."],
   O3:[3.91,"要是你查的是档案  查完就可以走了","If you’re just here for files, that’s your way out."],
   O4:[3.8,"只有做海伯利安实验  才需要两边的代码","For Hyperion, you’ll need codes from both wings."],
   O5:[4.6,"进到实验室以后照日志操作  别忘了把结果传回来","Follow the lab notes. Don’t forget to upload your results."],
   A1:[6.53,"我是诺拉  这地方关了这么久  有些传感器倒还在上班","Nora here. For a closed facility, Onyx has some remarkably busy sensors."],
   A2:[5.1,"工程区的能量读数有点怪  也许能帮马洛查出博士去哪儿了","Those energy spikes in Engineering might put Mallor on Jorrit’s trail."],
   A3:[4.68,"把异常读数带到交接点  剩下的交给马洛","Deliver those readings to the drop. Mallor can take it from there."],
   A4:[5.2,"我是诺拉  博士来过  可他什么时候进的楼  咱们还差一段记录","Nora here. We know he came back. We’re missing part of the timeline."],
   A5:[4.8,"研究翼的监控还在  我要的是那段安保记录","Research still has surveillance. I need the security records."],
   A12:[4.75,"把这份数据送到约好的地方  咱们就能接着往下查了","Deliver the data to the agreed drop. We’ll take it from there."],
   A6:[5.5,"我是诺拉  我看了货单  送进去的东西比运出来的多","Nora here. I checked the manifests. More went in than came out."],
   A7:[5.34,"要是有人在下面挖东西  研究翼的地震仪应该会有记录","If anyone was digging, the seismic sensors in Research should show it."],
   A8:[5.1,"我是诺拉  要在玛瑙底下开工  他们总得用电吧","Nora here. If someone was digging under Onyx, they needed power."],
   A9:[3.64,"跟着供电记录查下去  也许就知道他们把电用在哪儿了","Those power logs might tell us where it went."],
   A10:[2.9,"把用电数据传回来  马洛正等着看呢","Upload the power data for Mallor."],
   AS1:[5.1,"我是诺拉  文件里提到一种样本  专家们看完只问了我一句","Nora here. Our specialists read the file. They had one question."],
   AS2:[4.89,"实物呢  所以这趟咱得去研究翼  替他们拿一份回来","Where’s the sample? That’s what I need you to bring back from Research."],
   AS3:[5.07,"按手环上的标记找样本  交到指定地点  我们才能送检","Follow your marker. Get the sample to the drop for analysis."],
   D11:[6.05,"我是诺拉  还记得上次那组数据吗  客户想知道能不能再做出来","Nora here. Remember those numbers? The client wants to see if they hold up."],
   D12:[4.6,"所以咱们还得回趟玛瑙  把海伯利安再跑一遍","That means another trip to Onyx. Another run of Hyperion."],
   D13:[4.67,"把这次结果也传回来  两份放一块才好比","Send this run back too. We’ll compare them side by side."],
   B1:[5.69,"我是诺拉  公会核实过这单赏金了  目标资料在你手环里","Nora here. The Guild’s verified this bounty. Your mobiGlas has the details."],
   B2:[3.96,"工程翼的路不太好走  我先帮你认个门","Engineering’s a maze. Let me show you the way in."],
   B4:[4.41,"进去以后再认一遍人  合约里要找的就那一个","Once inside, confirm the ID. You’re after one person."],
   B3:[3.99,"目标在研究翼  我帮你把下去的路标出来了","Your target’s in Research. I’ve marked the way down."],
   H7:[4.6,"我是诺拉  你去工程翼  这趟的目标在左边","Nora here. You’re headed into Engineering. That’s the left wing."],
   C1:[4.48,"从大机库进去  有个岔口我得提前跟你说一声","Use the large hangar. There’s one turn I want you to know about."],
   H9:[6.3,"终点我留在你手环上了  别替人多跑一趟","Your contract has the exact stop. No sense going farther than you have to."],
   H8:[5.9,"我是诺拉  你去的是研究翼  一进大厅先看右手边","Nora here. You’re headed into Research. Look right as you enter the lobby."],
   UP:[5.78,"又见面了  上次那份我留着呢  这回得拿最新的跟它对一对","You again. I’ve kept the last set. We need a fresh one for comparison."],
   UE:[3.8,"工程区那批能量异常读数  麻烦再带一份回来","Another set of energy readings from Engineering, please."],
   US:[5.9,"这回查研究翼最新的安保记录  看后来还有谁来过","Pull the latest security records from Research. Let’s see who else came by."],
   UT:[4.5,"研究翼那边  地震波的读数有没有变  这才是关键","I need to know if the seismic readings in Research have changed."],
   UPW:[5.54,"还是工程区的用电记录  看看他们是不是还在用那一路电","Same power logs in Engineering. Let’s see if that circuit’s still drawing power."],
   A11:[3.97,"要是终端还没恢复  按合约指示把数据带回来","Terminal still down? Check your contract for the drop."]
 }
 // [Chinese break, English break, seconds from speech start].
 const cuts={
   D1:[13,27,2.71],
   D2:[14,38,2.47],
   D4:[12,41,2.76],
   M3:[10,43,3.29],
   E1:[10,28,2.11],
   D6:[9,31,2.35],
   R1:[9,33,2.51],
   R4:[10,25,2.18],
   R6:[8,24,1.83],
   D7:[14,35,2.39],
   D8:[10,41,2.64],
   D9:[14,37,2.36],
   Y10:[4,10,1.8],
   R2:[6,18,1.8],
   Y5:[10,35,2.28],
   Y6:[6,38,2.42],
   Y8:[4,17,1.8],
   Y9:[7,35,2.47],
   P1:[15,40,2.82],
   P2:[10,16,1.8],
   P4:[7,17,1.8],
   M2:[8,25,2.21],
   P6:[12,25,1.81],
   H3:[19,32,2.31],
   H5:[16,32,2.47],
   H6:[15,48,3.2],
   F1:[10,43,2.78],
   N1:[4,10,1.8],
   N2:[7,27,1.8],
   E2:[8,30,2.12],
   E4:[11,56,4.5],
   E5:[6,25,1.8],
   R5:[5,28,2.12],
   A1:[14,33,2.9],
   A2:[11,34,2.15],
   A3:[10,35,2.02],
   A4:[10,32,2.12],
   A6:[11,35,2.83],
   A7:[10,22,1.8],
   A8:[14,45,3.3],
   AS1:[15,41,3.09],
   AS2:[3,19,1.8],
   AS3:[10,19,1.8],
   D11:[16,34,2.72],
   D12:[10,32,2.03],
   B1:[16,44,3.19],
   C1:[6,21,1.8],
   H9:[10,33,2.82],
   H8:[13,39,2.56],
   UP:[14,34,2.38],
   US:[13,47,2.82],
   UPW:[10,31,2.06],
   A12:[12,36,2.53],
   Y2:[5,15,1.8],
   Y7:[7,12,1.8],
   H1:[4,10,1.8],
   A9:[9,16,1.8],
   H7:[11,42,2.7]
 }
 // A branch lists only the shots the current assignment requires.
 // The same source lines recur in different takes. Select a single continuous
 // narration per route so mobile clients never fetch or seek between phrases.
 const narratorFiles={
   P3M1:'v5/onyx-01.mp3',
   RAIN_CollectResources_YormandiEyes:'v5/onyx-02.mp3',
   P1M1:'v5/onyx-03.mp3',
   P1M2:'v5/onyx-04.mp3',
   P1M3:'v5/onyx-05.mp3',
   overview:'v5/onyx-06.mp3',
   P2M1:'v5/onyx-07.mp3',
   P2M2:'v5/onyx-08.mp3',
   P2M3:'v5/onyx-09.mp3',
   P2M4:'v5/onyx-10.mp3',
   ItemGathering_ASD:'v5/onyx-11.mp3',
   P3Repeat:'v5/onyx-12.mp3',
   bhg_bounty_title_ASD_Engineering_001:'v5/onyx-13.mp3',
   bhg_bounty_title_ASD_Research_001:'v5/onyx-14.mp3',
   engineering:'v5/onyx-15.mp3',
   research:'v5/onyx-16.mp3',
   P2M1_Repeat:'v5/onyx-17.mp3',
   P2M2_Repeat:'v5/onyx-18.mp3',
   P2M3_Repeat:'v5/onyx-19.mp3',
   P2M4_Repeat:'v5/onyx-20.mp3'
 }
 const takes={
   P3M1:{"dual":"D1 D2 D3","split":"D4 M3","left":"E1","codes":"D5","down":"D6 R1","stair":"R3 R4","exit":"R6","site":"D7 D8","result":"D9 D10"},
   RAIN_CollectResources_YormandiEyes:{"arrive":"Y10 Y2","split":"Y3 M3","levels":"R1 R2","stair":"R3 R4","exit":"R6","drop":"Y4 Y5","gate":"Y6","pools":"Y7 Y8 Y9"},
   P1M1:{"manual":"P1 P2 P3 P4","halls":"M1 M2 M3","roster":"P5 P6"},
   P1M2:{"arrive":"H1 H2","halls":"M1 M3","left":"E1 H3"},
   P1M3:{"arrive":"H5 H6","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 F1"},
   overview:{"arrive":"N1 N2","halls":"O1 M3 O2","eng":"E1 E2 E3","hazard":"E4 E5","levels":"R1 R2","labs":"R3 R4 R5","exit":"O3 O4 R6","site":"D7 D8","result":"O5"},
   P2M1:{"arrive":"A1 A2","halls":"M1 M3","left":"E1 A3"},
   P2M2:{"arrive":"A4 A5","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 A12"},
   P2M3:{"arrive":"A6 A7","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 A12"},
   P2M4:{"arrive":"A8 A9","halls":"M1 M3","eng":"E1 E2 E3","hazard":"E4 E5 A10"},
   ItemGathering_ASD:{"arrive":"AS1 AS2","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 AS3"},
   P3Repeat:{"dual":"D11 D12","split":"D4 M3","left":"E1","codes":"D5","down":"D6 R1","stair":"R3 R4","exit":"R6","site":"D7 D8","result":"D9 D13"},
   bhg_bounty_title_ASD_Engineering_001:{"arrive":"B1 B2","halls":"M1 M3","left":"E1 B4"},
   bhg_bounty_title_ASD_Research_001:{"arrive":"B1 B3","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 B4"},
   engineering:{"arrive":"H7 C1","halls":"M1 M3","eng":"E1 E2 E3","hazard":"E4 E5 H9"},
   research:{"arrive":"H8 C1","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 H9"},
   P2M1_Repeat:{"arrive":"UP UE","halls":"M1 M3","left":"E1 A3"},
   P2M2_Repeat:{"arrive":"UP US","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 A12"},
   P2M3_Repeat:{"arrive":"UP UT","halls":"M1 M3","levels":"R1 R2","labs":"R3 R4 A12"},
   P2M4_Repeat:{"arrive":"UP UPW","halls":"M1 M3","eng":"E1 E2 E3","hazard":"E4 E5 A10 A11"}
 }
 // [paint function, source in, source out].
 const shots={
   arrive:[0,.65,6.27], manual:[0,0,6.27],
   halls:[1,6.38,14.65],split:[1,9.24,14.61],
   roster:[1,8.67,14.67],
   eng:[2,14.78,23.34],left:[2,14.77,20.4],
   hazard:[3,23.41,31.35],codes:[3,23.51,30.5],
   levels:[4,31.5,39.6],down:[4,31.92,39.51],
   labs:[5,39.81,47.96],stair:[5,39.93,47.23],
   exit:[6,48.04,55.37],site:[7,55.56,64.41],
   dual:[0,.5,6.27],result:[8,64.58,72.45],
   drop:[9,0,8.26],gate:[10,0,4.18],pools:[11,0,11.28]
 }
 const paths={
   overview:['路线总览','Overview','overview'],
   personnel:['人事档案','Personnel files','P1M1'],
   engineering:['工程翼楼','Engineering','engineering'],
   research:['研究翼楼','Research','research'],
   dual:['海伯利安  /  双翼','Hyperion  /  Both wings','P3M1'],
   yormandi:['约曼迪  /  大蛇','Yormandi','RAIN_CollectResources_YormandiEyes']
 }
 // Stable voice segments and short bilingual caption cuts are deliberately
 // independent. Subtitles never split a recording or restart an audio cue.
 function compile(route,task=null) {
   const explicit=definitions.find(d=>d[1]===route)
   if(explicit){route=explicit[0];task=explicit}
   if(!Object.hasOwn(paths,route))return
   const [cn,en,example]=paths[route],key=task?.[1]||example
   const cueText=[],spoken=[],steps=[],times=[0],sequence=Object.entries(takes[key])
   const sec=n=>Math.round(n*100)/100
   for(const [i,[shot,codes]] of sequence.entries()){
     const [scene,from,to]=shots[shot],start=times.at(-1)
     let now=sec(start+(i===0?.88:.08))
     for(const id of codes.split(' ')){
       const [dur,zh,eng]=lines[id],end=sec(now+dur)
       spoken.push({id,start:now,end,zh,en:eng})
       if(cuts[id]){
         const [z,e,offset]=cuts[id],at=sec(now+offset)
         cueText.push([now,at,zh.slice(0,z).trimEnd(),eng.slice(0,e).trimEnd()],[at,end,zh.slice(z).trimStart(),eng.slice(e).trimStart()])
       }else cueText.push([now,end,zh,eng])
       now=end
     }
     const finish=sec(now+(i===sequence.length-1?.54:.08))
     steps.push({key:shot,scene,from,to,start,finish})
     times.push(finish)
   }
   const event={route,key,task,steps,voice:narratorFiles[key],title:['玛瑙设施  /  '+(task?.[2]||cn),'Onyx  /  '+(task?.[3]||en)],beats:times,cues:cueText,spoken,speaker}
   event.paint=(d,k)=>paint(d,k,event)
   return event
 }
 function variant(route,c){
   if(route)return compile(route)
   const row=contractRow(c)
   return compile(row?.[0]||'overview',row)
 }
 window.SLOnyx=Object.freeze({
   match,
   resolve:c=>{const r=contractRow(c);return r?{route:r[0],key:r[1],title:[r[2],r[3]]}:null},
   routes:()=>Object.entries(paths).map(([id,[zh,en]])=>({id,zh,en})),
   scenarios:()=>[...definitions.map(([route,id,zh,en])=>({id,zh,en,route})),
     ...['overview','engineering','research'].map(id=>({id,zh:paths[id][0],en:paths[id][1],route:id}))],
   spoken:()=>Object.fromEntries(Object.entries(lines).map(([id,row])=>[id,row.slice()])),
   sheet:(route,c)=>variant(route,c)?.spoken
 })
function paint(d,k,event) {
 const {g,alpha,path,line,rect,ring,dot,glow,text,ticks,brackets,chevrons,hud,vignette,camera,grid,
   gradient,panel,extrude,vector,actor,tag,target,heading,word,P}=d
 const {S,C,rng,limit,ease,mix,ramp,fade,interp,color,tau}=k
 let W,H,portrait,clock
 const ice='#9de4f4',white='#e3f4fb',mint='#74f6c7',brass='#ffc679',rust='#ff7869'
 const graphite={edge:'#668da99e',face:'#122c3c',wall:'#0a1925',detail:13,roof:'#799bae83'}
 const opal={edge:'#addee8bb',face:'#426777',wall:'#173743',detail:8,roof:'#b1dce09f'}
 const lit={edge:'#7eedfee0',face:'#1d5467',wall:'#0b253b',detail:13,roof:'#84e5f599'}
 const orange={edge:'#ffc779ac',face:'#764525',wall:'#422d25',detail:4,roof:'#ffdd9a84'}
 const clean={edge:'#b0fcd0cb',face:'#194f4a',wall:'#123230',detail:5,roof:'#73ecbb77'}
 const steel={edge:'#789fb8c7',face:'#204052',wall:'#0e2939',detail:13,roof:'#6986aace'}
 const hull=(x,y,w,h,b=4)=>panel(x-w*.5,y-h*.5,w,h,Math.min(b,w*.4,h*.4))
 const oval=(x,y,a,b=a,n=32,start=0)=>Array.from({length:n},(_,j)=>[x+a*C(tau*j/n+start),y+b*S(tau*j/n+start)])
 const block=(p,x,y,z,w,h,l,style=steel,b=4)=>extrude(p,hull(x,y,w,h,b),z,z+l,style)
 const tube=(p,x,y,z,r,l,ink=steel,n=14)=>extrude(p,oval(x,y,r,r,n),z,z+l,ink)
 const contour=(p,pts,z,c=ice,w=1,f='')=>path(pts.map(([x,y])=>p([x,y,z])),c,w,f,true)
 const stroke=(p,a,b,ink=ice,l=1.4)=>path([p(a),p(b)],ink,l)
 function trace(p,route,stage,ink=mint,pawn=true) {
   const {xy,heading}=vector(route.map(p),stage,ink,2.7)
   if(pawn)actor(xy,heading,true,.92,0,ink)
   return xy
 }
 function lamp(p,q,c=brass,r=3){
   const [x,y]=p(q)
   glow(x,y,r*6,c,.71);dot(x,y,r,c);dot(x,y,r*.47,white)
 }
 function pin(p,q,cn,en,cn2,en2,dx,dy,ink,on){
   const a=p(q)
   if(on<=.01||a[0]<0||a[0]>W||a[1]<0||a[1]>H)return
   const safe=ramp(Math.min(a[0],W-a[0],a[1],H-a[1]),0,41)
   tag(a,word(cn,en),word(cn2,en2),dx,dy,ink,on*safe)
 }
 function meter(p,q,v){
   const [x,y]=p(q)
   alpha(v,()=>{
     ring(x,y,19,mint,1.42,0,tau);dot(x,y,16,'#08232b')
     rect(x-2.5,y-11,5,22,mint);rect(x-11,y-2.5,22,5,mint)
   })
 }
 function beam(p,x,y,b,h){
   for(const n of [1,-1])stroke(p,[x+n*4,y,b],[x+n*4,y,h],'#9dbbd0b6',1.57)
   for(let i=b;i<h;i+=10){
     stroke(p,[x-4,y,i],[x+4,y,Math.min(h,i+10)],'#92c3db8a',1.14)
     stroke(p,[x+4,y,i],[x-4,y,Math.min(h,i+10)],'#92c3db8a',1.14)
   }
   lamp(p,[x,y,h],brass,1.83)
 }
 function haze(){
   glow(W*.61,H*.45,W*.55,'#14707b',.18,H*.46)
   glow(W*.09,H*.77,W*.23,'#b76831',.065,H*.46)
 }
 function deck(p,x,y,z,sx,sy,ink=steel){
   block(p,x,y,z-8,sx-4,sy-4,6,graphite,10)
   block(p,x,y,z-2,sx,sy,2,ink,12)
   contour(p,hull(x,y,sx-16,sy-16,10),z+.1,'#87bcc87e',1)
 }
 function sub(pr,x,y,z,yaw=0){
   return ([i,j,h=0])=>pr([x+C(yaw)*i-S(yaw)*j,y+S(yaw)*i+C(yaw)*j,z+h])
 }
 // The surface is a raised topographic sample. Heights vary per site and
 // the outline is deliberately unlabelled: only the contract pins a location.
 const strata=rng(87219)
 const levels=Array.from({length:33},(_,n)=>Array.from({length:64},(_,i)=>{
   const a=tau*i/64,b=n*9
   const r=92+b+(7*S(11*a)+31*S(5*a)+14*S(19*a))*ease(n/9)
   const z=-18+Math.min(1,n/8)*(7+11*C(a*5)*S(n*.17)+3*S(i*.82)+strata()*3)+n*.99
   return [r*C(a),r*.65*S(a),z]
 }))
 function pad(p,door) {
   block(p,0,0,-18,131,101,17,steel,10)
   block(p,0,0,-4,126,95,8,opal,7)
   block(p,0,0,4,116,80,5,graphite)
   for(const i of [-1,1]){
     const dy=i*(19+door*32)
     block(p,0,dy,9,110,37,2,steel)
     for(let j=-42;j<=42;j+=14)stroke(p,[j,dy-16,11],[j,dy+16,11],'#9bc8d987',1)
     stroke(p,[-50,dy-i*14,12],[50,dy-i*14,12],brass,1.36)
     for(const j of [-44,-11,11,44])lamp(p,[j,40*i,10],door>.5?mint:brass,1.5)
     for(const l of [-1,1]){
       block(p,57*l,40*i,5,8,6,6,opal)
       lamp(p,[57*l,40*i,12],ice,1.9)
     }
   }
 }
 function surface(t) {
   const into=ramp(t,3.33,6.97),rise=ramp(t,0,1.4)
   const focus=interp([0,0,12],[-99,0,0],into)
   const p=camera([W*(portrait?.503:.629)-W*(portrait?0:.13)*into,H*(portrait?.558:.493)],
     Math.min(W*(portrait?.00219:.00148),H*.00235)*(.77+.19*rise+.54*into),
     -.51+.063*clock,.56+.69*into,focus)
   grid(p,0,0,-28,441,38,'#92bfdb24')
   for(let k=levels.length-1;k>=0;k--){
     const c=levels[k]
     path(c.map(p),k%5?'#70b6bd67':'#a6d4d9ae',k%5?.94:1.27,'#102d3bbc',true)
   }
   deck(p,0,0,-9,377,151,graphite)
   for(const i of [-1,1]){
     pad(sub(p,i*99,0,0),i===-1?ramp(t,3.51,5.31):0)
     for(let j=-2;j<3;j++)block(p,i*99+j*24,61,-9,21,12,10)
   }
   block(p,0,-6,-10,65,130,22,graphite)
   block(p,0,-24,12,57,67,39,steel)
   block(p,4,-16,51,41,38,10,opal)
   for(const i of [-1,1]){
     beam(p,i*15,-30,51,83+i*5)
     for(let j=0;j<4;j++)block(p,i*11,j*10+17,12,19,9,11,steel)
   }
   for(let n=0;n<4;n++)stroke(p,[-21,10,20+n*8],[21,10,20+n*8],'#c4e6ed80',1.44)
   alpha(ramp(t,3.38,4.25),()=>{
     const at=trace(p,[[-171,-41,182],[-99,0,98],[-99,0,12],[-99,0,-16]],ramp(t,3.8,6.43))
     target(p([-99,0,11]),37,mint)
     tag(at,word('机库','Hangar'),word('核对合约地点','CHECK LOCATION'),portrait?94:131,portrait?-92:-108,mint,fade(t,3.71,6.44))
   })
   const x=W*.068,y=H*(portrait?.176:.299),size=portrait?56:66
   alpha(1-ramp(t,3.2,4.66),()=>{
     rect(0,0,W*.61,H,gradient(0,0,W*.61,0,[[0,'#041423eb'],[.43,'#041423c7'],[1,'#04142300']]))
     const main=word('玛瑙设施','ONYX FACILITY')
     text(main.slice(0,Math.ceil(main.length*ramp(t,0,.67))),x,y,size,white,'left',W*.41,700)
     const task=event.task
     const goal=task?[task[2],task[3]]:paths[event.route]
     const lines=[
       ['斯坦顿  /  地下研究区','STANTON  /  SUBSURFACE'],
       event.route==='yormandi'?['约曼迪  /  洞穴支线','YORMANDI  /  DETOUR']:task?.[1].startsWith('bhg_')?['设施赏金','FACILITY BOUNTY']:['霍克罗事务所  /  约里特卷宗','HOCKROW AGENCY  /  JORRIT DOSSIER'],
       ['目标  /  '+goal[0],'OBJECTIVE  /  '+goal[1].toUpperCase()]
     ]
     lines.forEach(([cn,en],i)=>{
       const u=word(cn,en),v=ramp(t,.55+.56*i,1.13+.56*i)
       const Y=y+(i+1)*39+25
       rect(x,Y-9,4,18,brass)
       text(u.slice(0,Math.ceil(v*u.length)),x+19,Y,portrait?25:22,i===2?mint:ice,'left',W*(portrait?.65:.328),540)
     })
   })
 }
 function lobby(t) {
   const enter=ramp(t,5.8,8.25),part=ramp(t,9.52,12.57)
   const p=camera([W*.512,H*.48],Math.min(W*.00148,H*.00281)*(1.33-.23*enter-.10*part),
     -.29+.23*enter+.064*part,.874+.313*part,[0,-23+21*part,9])
   grid(p,0,0,-48,511,35)
   deck(p,0,2,0,308,213)
   deck(p,0,-121,0,207,81)
   deck(p,0,121,0,184,63)
   for(const i of [-1,1]){
     const panelStyle=i<0?orange:lit
     deck(p,i*208,4,0,136,70)
     block(p,i*226,4,0,95,54,15,panelStyle,6)
     for(let j=0;j<5;j++){
       const x=i*(190+16*j)
       stroke(p,[x,-13,17],[x,19,17],i<0?brass:ice,1.59)
     }
     for(let j=-1;j<2;j++)block(p,i*112,j*26-69,0,20,20,17,graphite)
     block(p,i*53,105,1,54,22,13,opal)
     beam(p,i*142,-86,1,45)
   }
   tube(p,0,0,1,49,22,graphite,8)
   tube(p,0,0,23,41,4,steel,8)
   tube(p,0,0,27,32,1,graphite,8)
   for(let j=0;j<8;j++){
     const a=tau*j/8
     stroke(p,[36*C(a),36*S(a),27],[45*C(a),45*S(a),24],'#addded99',2.38)
   }
   for(const a of [-1,1])stroke(p,[-11,a*11,29],[11,-a*11,29],rust,2.6)
   block(p,0,61,0,72,16,9,opal)
   stroke(p,[-30,60,11],[30,60,11],mint,1.9)
   for(const x of [-47,0,47]){
     block(p,x,-127,0,33,53,4,clean)
     block(p,x,-127,4,21,41,3,opal)
     block(p,x,-141,7,18,10,3,lit)
   }
   const a=fade(t,6.64,10.93,.42)
   meter(p,[0,-127,13],a)
   pin(p,[0,-127,15],'医疗站','Medical station','三张医疗床  /  T1','3 MED BEDS  /  T1',100,-48,mint,a)
   pin(p,[0,0,32],'中央电梯','Central lift','停运','OUT OF SERVICE',-122,-47,rust,fade(t,6.68,10.14))
   const go=ramp(t,9.12,10.84)
   trace(p,[[0,149,5],[0,84,5]],go)
   alpha(go,()=>{
     for(const i of [-1,1]){
       if(event.route==='engineering'&&i>0||['research','yormandi'].includes(event.route)&&i<0)continue
       const ink=i<0?brass:ice
       const stage=ramp(t,10.33+(i+1)*.68,11.97+(i+1)*.68)
       const st=trace(p,[[0,84,5],[62*i,64,7],[79*i,5,6],[142*i,5,9],[226*i,5,19]],stage,ink,false)
       dot(...st.slice(0,2),4,ink)
       pin(p,[i*213,4,18],i<0?'工程翼楼':'研究翼楼',i<0?'Engineering':'Research',
         i<0?'A 区':'B 区',i<0?'SECTOR A':'SECTOR B',i*43,portrait?117:94,ink,stage)
     }
   })
   pin(p,[0,64,12],'接待处','Reception','面向前台','FACE THE DESK',80,77,white,fade(t,9.62,11.8))
 }

 // Sector A. Left/right cues are given looking in from the access corridor.
 const ridges=Array.from({length:15},(_,i)=>{
   const a=tau*i/15
   return [C(a)*(.64+.34*strata()),S(a)*(.64+.34*strata()),strata()]
 })
 function rocks(p,x,y,z,w,h,high){
   const seed=x*.581+y*.91
   const foot=ridges.map(([i,j],n)=>[i*w*(1+.21*C(seed+n))+x,j*h*(1+.14*S(seed+n))+y,z])
   const top=foot.map(([i,j],n)=>[mix(i,x+.28*w*S(seed),.61+.19*S(seed+n)),mix(j,y+.47*h*C(seed),.61+.23*C(seed+n)),z+high*(.52+.44*ridges[n][2]+.22*S(seed))])
   for(let i=0;i<foot.length;i++){
     const a=foot[i],b=foot[(i+1)%foot.length],c=top[(i+1)%foot.length],e=top[i]
     path([a,b,c,e].map(p),'#80a8b053',.78,i%2?'#102a36':'#233947',true)
     if(i%3)path([a,b,c].map(p),'#8cc7d13e',.58,i%2?'#384c5740':'#0b2129aa',true)
   }
   path(top.map(p),'#789dab87',.87,'#304f5d',true)
 }
 function power(t) {
   const s=ramp(t,15.64,20.48),a=ramp(t,19.51,23.91)
   const p=camera([W*.507,H*.49],Math.min(W*.00179,H*.00231)*(1.16+.056*s+.26*a),
     .18-.27*s+.31*a,.897+.115*S(clock*.67),[-32+32*s,111-154*s-134*a,18])
   grid(p,0,0,-39,566,39,'#64d7d51e')
   for(const i of [-1,1])for(let j=0;j<8;j++){
     rocks(p,(197+19*C(j*2))*i,236-j*75,-18,53,67,31+26*S(i*j*4))
   }
   for(let i=0;i<4;i++)rocks(p,-100,92+35*i,-6,82,77,10)
   deck(p,0,155,1,124,194,graphite)
   deck(p,0,6,0,282,183,graphite)
   deck(p,0,-171,0,156,181,graphite)
   deck(p,-108,-156,0,84,102)
   for(const k of [1,-1]){
     for(let j=0;j<4;j++)block(p,k*(28+j*8),138,0,6,162,9,steel)
     for(const y of [94,139,206])block(p,k*40,y,10,39,3,2,opal)
   }
   rocks(p,2,147,8,59,54,56)
   for(const [x,y,z] of [[-21,143,69],[18,156,68],[28,135,96],[-14,174,56],[0,174,43]])rocks(p,x,y,12,13,15,z)
   for(let i=0;i<5;i++)rocks(p,-165,103+24*i,0,34,39,24+18*C(i*2))
   for(const i of [-1,1]){
     const x=i*102
     block(p,x,0,1,58,53,19,i<0?clean:lit,6)
     block(p,x,-4,20,41,28,9,opal)
     if(i>0)for(let j=-16;j<=16;j+=8)stroke(p,[x+j,-12,29],[x+j,3,29],ice,1.29)
     lamp(p,[x,15,22],i<0?mint:ice,2.8)
   }
   for(let i=-1;i<=1;i++){
     const x=i*45,z=i===0?72:53
     tube(p,x,14,2,23,z,steel)
     for(let y=9;y<z;y+=9)contour(p,oval(x,14,23,23,17),y,'#9aded785',1.02)
     tube(p,x,14,z+2,21,4,opal)
     tube(p,x,14,z+6,13,3,lit)
     tube(p,x,14,z+9,7,2,graphite)
     lamp(p,[x,14,z+11],ice,2.7)
   }
   for(let j=0;j<6;j++)block(p,-119+(j%2)*27,-184+Math.floor(j/2)*28,0,23,25,17,steel)
   tube(p,0,-162,2,53,24,steel,24)
   tube(p,0,-162,26,45,16,graphite,18)
   tube(p,0,-162,42,28,13,orange)
   for(let j=0;j<11;j++)contour(p,oval(0,-162,29+j*3,29+j*3,41),45-j*2,brass,.91)
   for(let j=0;j<6;j++){
     const y=-227-j*19
     path(Array.from({length:31},(_,i)=>p([26*C(tau*i/30),y,28+26*S(tau*i/30)])),'#98cbd58c',3)
   }
   const route=[[1,227,15],[-34,208,13],[-99,177,6],[-114,135,5],[-85,94,8],[-28,70,6],[72,60,5],[100,17,5],[73,-60,5],[43,-93,6],[0,-120,26]]
   trace(p,route,.52*ramp(t,15.2,18.31)+.22*ramp(t,18.44,20.43)+.26*ramp(t,20.57,22.51))
   pin(p,[0,147,73],'石笋封路','Blocked','主通道','MAIN WALKWAY',114,-56,rust,fade(t,14.86,18.19))
   pin(p,[-112,128,5],'左侧洞口','Left cave','绕过石笋','DETOUR',-67,82,mint,fade(t,15.57,19.23))
   pin(p,[0,14,86],'冷凝器','Condensers','','',-87,-112,ice,fade(t,17.98,20.61))
   pin(p,[-102,-4,31],'出口电梯','Exit lift','','',-89,53,mint,fade(t,18.49,20.78))
   pin(p,[102,-4,31],'控制室','Control room','','',86,42,ice,fade(t,18.42,21.05))
   pin(p,[0,-162,55],'燃料反应堆','Fuel reactor','前方通向核心','CORE AHEAD',113,-48,brass,fade(t,20.57,23.78))
 }
 const axis=['ALPHA','BETA','GAMMA']
 function core(t) {
   const s=ramp(t,22.82,25.43),view=ramp(t,26.59,31.96)
   const sc=Math.min(W*.00188,H*.00171)
   const p=camera([W*.518,H*.487],sc*(.75+.24*s+.15*view),-.39+.14*(d.steady?0:t-23),.584+.656*view,[0,0,32])
   grid(p,0,0,-65,440,38)
   const dome=204,bowl=oval(0,0,dome,dome,80)
   extrude(p,bowl,-45,-34,graphite)
   for(let k=0;k<7;k++){
     const r=168-22*k
     contour(p,oval(0,0,r,r,80),-34,'#7abdd36b',1.4)
   }
   // Six gantries and three supports. Numbers are intentionally not
   // projected onto invented bearings. The in-game green light sets the order.
   for(let j=0;j<24;j++){
     const a=tau*j/24
     const u=sub(p,0,0,-32,a)
     const arc=Array.from({length:11},(_,i)=>[dome*C(i*.143),0,dome*.74*S(i*.143)])
     path(arc.map(u),'#87d5d476',j%4===0?2.16:1.04)
     if(j%4===0){
       const live=j===8?ramp(t,27.23,28.36):0
       block(u,168,0,0,47,33,19,live>.51?clean:steel)
       block(u,164,0,19,47,29,4,live>.51?clean:opal)
       for(const k of [1,-1]){
         block(u,111,12*k,15,70,5,5,steel)
         stroke(u,[81,12*k,21],[140,12*k,21],live>.51?mint:'#689cabb3',2)
       }
       lamp(u,[152,0,24],live>.51?mint:ice,2.52+2.5*live)
     }
   }
   for(let j=1;j<6;j++){
     const a=j*tau/25
     contour(p,oval(0,0,dome*C(a),dome*C(a),68),-32+dome*.74*S(a),'#9bdce537',1.02)
   }
   for(let j=0;j<3;j++){
     const a=tau*(j+.22)/3,u=sub(p,0,0,0,a)
     block(u,58,0,-32,24,27,107,steel)
     block(u,58,0,75,33,31,10,opal)
     for(let k=0;k<5;k++)block(u,58,0,12+k*9,26,28,3,orange)
     const [x,y]=u([58,0,99])
     text(axis[j],x,y,portrait?18:15,white,'center',92,600,true)
   }
   const q=p([0,0,46])
   glow(q[0],q[1],173,brass,.52)
   dot(q[0],q[1],18,brass);dot(q[0],q[1],11,white)
   for(let j=0;j<28;j++){
     const a=clock*.51+j*1.94,r=21+7*S(j*2.3+clock*1.2)
     const b=p([r*C(a),r*S(a),46+18*C(j*4+clock)])
     stroke(p,[0,0,46],[r*C(a),r*S(a),46+18*C(j*4+clock)],'#ffdb9cac',1.1)
     dot(b[0],b[1],1.59,white)
   }
   const pulse=ramp(t,24.26,26.82)
   alpha(1-pulse,()=>{
     for(let j=0;j<3;j++){
       const r=19+243*pulse-j*5
       contour(p,oval(0,0,r,r,76),44,color(brass,.87-.29*j),j?1.75:3.01)
     }
   })
   pin(p,[0,0,46],'辐射脉冲','Radiation pulse','约 30 秒一次  /  非计时','~30 S  /  ILLUSTRATION',portrait?131:220,-87,brass,fade(t,23.76,27.91))
   const active=[152*C(tau/3),152*S(tau/3),-8]
   alpha(fade(t,27.48,31.63),()=>{
     target(p(active),31,mint)
     if(event.route!=='dual')pin(p,active,'外圈栈桥','Outer gantry','六处  /  认准绿灯','6 TOTAL  /  GREEN LIGHT',-102,-66,mint,1)
   })
 }

 // Research cutaway. Inaccessible slabs and a separate riser for the
 // express lift keep the Site-B exit on one distinct from reception on four.
 const floors=[
  ['出口','Exit'],['封闭','Closed'],['封闭','Closed'],['接待','Reception'],['办公','Operations'],
  ['异星科技','Xenotech'],['数据处理','Data'],['医疗研究','Medical'],['中庭','Atrium']
 ]
 function section(t,last=false) {
   const descend=ramp(t,35.57,39.14),up=ramp(t,48.72,51.77),pull=ramp(t,47.49,49.26)
   const at=last?9-8*up:4+2*descend
   const narrow=H/W>.89&&H/W<1.37
   const split=last?1:mix(.66,1,ramp(t,30.81,33.61))
   const thick=(portrait?81:70)*split
   const z=n=>(5-n)*thick
   const pitch=last?.239+.076*up:.212+.161*descend
   const yaw=last?-.35+.23*pull:.038-.27*ramp(t,31.27,37.91)
   const mag=Math.min(W*.00151,H*(narrow?.000849:portrait?.000993:.000934))
   const project=camera([W*.513,H*.471],mag*(last?1.24-.24*pull+.12*ramp(t,51.73,54.89):1.034+.087*descend),
     yaw,pitch,[0,0,last?mix(z(9),0,pull)+ramp(t,51.5,55.65)*99:z(at)*.53],4.51)
   const ratio=limit((W/H-1.05)*.83)
   const p=([x,y,z=0])=>project([x*(1+.84*ratio),y,z])
   grid(p,0,0,z(9)-77,541,43)
   for(let m=0;m<4;m++){
     const dx=221*(m%2?1:-1),dy=m>=2?43:-41
     stroke(p,[dx,dy,z(9)-32],[dx,dy,z(1)+11],'#73aeb070',1.6)
   }
   for(let n=9;n>=1;n--){
     const pad=z(n),q=[-172,47,pad+4],sealed=n===2||n===3
     const live=(last?(n===1||n===9):(n===4||n===6||n===5))
     const ink=live?(n===4?brass:mint):sealed?'#7b8996':'#80bbcd'
     alpha(sealed?.42:live?1:.72,()=>{
       const active=limit(1-Math.abs(n-at))
       const hullStyle=sealed?graphite:active>.45?clean:live?steel:graphite
       deck(p,0,0,pad,348,94,hullStyle)
       for(let j=0;j<6;j++){
         const x=-130+j*49
         const b=(11*n+j*5)%9
         block(p,x,-22,pad,34+b,38,b+11,live?steel:graphite)
         if(live)stroke(p,[x-7,0,pad+9],[x+12,0,pad+9],ink,1.45)
       }
       const [X,Y]=p(q)
       const face=p([174,47,pad+4])
       stroke(p,[-155,46,pad+1],[160,46,pad+1],color(ink,.67),1.46+active)
       if(sealed)for(let i=0;i<16;i++)stroke(p,[i*20-160,5,pad+2],[i*20-147,41,pad+2],ink,1.38)
       const h=portrait?26:24
       const label=String(n).padStart(2,'0')+'   '+word(...floors[n-1])
       const cap=Math.max(112,X-W*.054)
       const goal=X-31
       alpha(ramp(Y,H*.145,H*.19)*ramp(Y,H*.822,H*.77),()=>{
         text(label,goal,Y,h,ink,'right',cap-32,live?670:510)
         line(goal+9,Y,X,Y,ink,1.46)
       })
       if(live)rect(face[0]+2,face[1]-2,15,4,ink)
     })
   }
   if(last){
     for(const x of [124,169])stroke(p,[x,54,z(9)],[x,54,z(1)],'#7eeacda3',2.4)
     const y=z(9)+up*(z(1)-z(9))
     block(p,146,54,y,42,41,28,clean)
     trace(p,[[0,24,z(9)+8],[146,54,z(9)+8],[146,54,y+8]],1,mint)
     const e=[146,54,y+9]
     pin(p,e,'中庭电梯','Atrium lift','09 → 01  /  直达','09 → 01  /  DIRECT',79,portrait?78:7,mint,fade(t,48.04,52.42))
     alpha(ramp(t,51.44,52.06),()=>{
       const entry=[222,56,z(1)+7]
       const mark=trace(p,[[146,54,z(1)+8],entry],ramp(t,51.61,53.42),brass,false)
       target(mark,22,brass)
       pin(p,entry,'站点 B','Site B','从 01 层离开','EXIT ON 01',61,84,brass,1)
       pin(p,[0,3,4],'研究 B 区','Research','位于主设施内','SECTOR B',108,61,ice,fade(t,51.68,55.56))
     })
   }else{
     const reception=z(4)+8
     for(const x of [-67,67]){
       stroke(p,[x-14,40,reception],[x-14,40,z(6)],x>0?mint:'#bd808a78',2)
       stroke(p,[x+14,40,reception],[x+14,40,z(6)],x>0?mint:'#bd808a78',2)
       block(p,x,40,reception,34,31,6,x>0?clean:graphite)
     }
     const [x,y]=p([-67,40,reception+10])
     for(const i of [-1,1])line(x-9,y-i*9,x+9,y+i*9,rust,2.67)
     alpha(ramp(t,32.14,32.94),()=>{
       const p1=p([67,40,reception+11])
       target(p1,25,mint)
       pin(p,[67,40,reception+9],'接待层','Reception','地下 04  /  入口','04  /  ENTRY',104,-72,brass,fade(t,31.49,35.61))
       const runner=trace(p,[[67,40,reception+12],[67,40,z(5)+8],[94,45,z(5)+6],[94,45,z(6)+6]],descend)
       tag(runner,word('开放井道','Open shaft'),word('注意落差','WATCH YOUR STEP'),127,56,mint,fade(t,35.4,39.94))
     })
   }
 }
 function labs(t){
   const begin=ramp(t,39.21,41.32),lower=ramp(t,42.74,47.23)
   const angle=.36-.24*begin+.07*lower
   const z=n=>(7-n)*95
   const p=camera([W*.497,H*.47],Math.min(W*.00146,H*.00137)*(1.18-.16*lower),
     -.22+.119*begin+.08*lower,.419+angle,[-15,0,55-153*lower])
   grid(p,0,0,-246,441,48)
   for(let n=9;n>=6;n--){
     const b=z(n),on=n===6?1-lower:n===7?.5:lower
     alpha(.41+.59*on,()=>{
       deck(p,0,0,b,384,163,n===7?graphite:steel)
       for(const i of [-1,1])for(let j=0;j<5;j++){
         const x=104*i+j*17*i
         block(p,x,-42,b,14,52,23,n===7?steel:graphite)
         if(n===7)for(let y=-54;y<-24;y+=9)lamp(p,[x,y,b+24],ice,1)
       }
       if(n===9){
         tube(p,91,11,b,31,16,clean,10)
         contour(p,oval(91,11,16,16,10),b+17,mint,1.75)
       }
       if(n===8)for(let j=0;j<6;j++)tube(p,56+j*15,17,b,6,14,lit,8)
       if(n===6){
         const rim=hull(0,2,162,81,17)
         contour(p,rim,b+1,'#91ccdbf2',1.68,'#0a1524')
       }
     })
   }
   const from=[-122,40,z(6)+2],bend=[-52,66,z(7)+2],landing=[-122,40,z(8)+2],end=[-52,66,z(9)+2]
   for(const [a,b] of [[from,bend],[bend,landing],[landing,end]]){
     for(let j=0;j<13;j++){
       const [x,y,h]=interp(a,b,j/13)
       block(p,x,y,h,10,25,3,opal)
     }
   }
   // The fighter is a category glyph. References disagree on exact variant.
   const symbol=p([0,1,z(6)+29])
   const sz=portrait?1.21:1.1
   alpha(1-.86*lower,()=>{
     for(const i of [-1,1]){
       stroke(p,[42*i,-38,z(6)+79],[40*i,-1,z(6)+18],'#80cddb97',1)
       stroke(p,[42*i,-38,z(6)+79],[0,-38,z(6)+79],'#80cddb97',1)
     }
     glow(symbol[0],symbol[1],102,brass,.2)
     g.save();g.translate(symbol[0],symbol[1]);g.scale(sz,sz)
     for(let i of [1,-1])path([[0,28],[i*63,-8],[i*70,-20],[i*34,-9],[i*12,-17],[0,-8]],brass,1.72,'#63402c',true)
     line(0,-11,0,24,brass,2.89);g.restore()
     pin(p,[48,3,z(6)+29],'悬吊战机','Suspended fighter','06 层  /  剜度','06  /  VANDUUL',105,-82,brass,fade(t,39.87,43.91))
   })
   trace(p,[[0,65,z(6)+4],from,bend,landing,end],.31*ramp(t,40.89,43.48)+.69*ramp(t,43.48,47.22))
   pin(p,from,'B 楼梯','Stairwell B','通往 08 和 09','TO 08  /  09',-79,-64,mint,fade(t,41.5,46.42))
   const warning=fade(t,43.87,48.42,.48)
   alpha(warning,()=>{
     for(const n of [8,9])for(let j=0;j<3;j++){
       const x=52+j*24+6*S(clock+j+n),y=29+21*C(.62*clock+n*11+j)
       actor(p([x,y,z(n)+10]),2.83+.35*S(clock+j),false,.81,n+j,rust)
     }
     pin(p,[118,22,z(8)+8],'寇骈犬','Kopions','08 和 09 层','SUBLEVELS 08–09',89,61,rust,1)
   })
 }

 // Optional Yormandi route only. Trustees use different left/right callouts
 // standing on opposite ends of the walkway; use the railing as the landmark.
 function trench(t){
   const tilt=ramp(t,1.38,6.99),push=ramp(t,4.08,8.08)
   const p=camera([W*.513,H*.477],Math.min(W*.00142,H*.00169)*(1.19+.15*tilt),
     -.317+.38*tilt,.542+.56*tilt,[83-152*tilt,0,71-125*push])
   grid(p,0,0,-115,519,31)
   for(let k=-4;k<=4;k++){
     rocks(p,76*k,-140,-98,85,105,106+33*C(k))
     rocks(p,76*k,133,-99,55,56,58+19*S(k))
   }
   const track=[[-306,-27],[-235,-41],[-186,-13],[-116,0],[-74,-26],[0,-46],[57,-49],[102,-11],[61,19],[19,34],[-44,35],[-86,58],[-162,61],[-228,35],[-293,50]]
   extrude(p,track,-117,-78,steel)
   for(const v of [[-156,-63],[-240,-91],[-164,95],[-64,113],[-4,-80],[61,-89],[134,41]])rocks(p,...v,-93,48,38,78)
   for(const x of [42,213])for(const y of [-55,-11])beam(p,x,y,-82,123)
   deck(p,128,-33,114,236,59,steel)
   deck(p,266,-32,114,76,111,graphite)
   for(let j=0;j<7;j++){
     for(const x of [25,99,187])stroke(p,[x+j*7,-8,114],[x+j*7,-58,114],'#76a2ad88')
   }
   for(let j=0;j<6;j++)block(p,46+j*23,-4,115,22,5,19,graphite)
   block(p,105,-4,118,98,8,13,{edge:'#93a6b4c2',wall:'#04090e',face:'#050910'},1)
   stroke(p,[19,-3,136],[176,-3,136],'#fae1949c',1.3)
   for(const x of [19,176])lamp(p,[x,-3,136],brass,3)
   for(const [x,y,h] of [[88,32,51],[54,26,19],[29,12,-14],[-12,0,-46],[-55,-11,-65]]){
     rocks(p,x,y,-88,37,26,h+88)
     lamp(p,[x+7,y,h],mint,2.34)
   }
   const gate=sub(p,-248,6,-78)
   block(gate,0,0,1,22,68,64,opal)
   block(gate,12,0,1,7,46,50,graphite)
   for(const k of [-1,1])stroke(gate,[17,k*23,2],[17,k*23,50],brass,2.12)
   const route=[[268,-28,119],[173,-31,121],[103,-25,119],[90,-1,142],[87,29,53],[54,26,25],[26,12,-9],[-10,0,-39],[-54,-11,-61],[-112,14,-70],[-185,18,-68],[-222,6,-72]]
   trace(p,route,.37*ramp(t,.6,4.1)+.63*ramp(t,4.1,8.16))
   pin(p,[182,-36,119],'站点 B 栈道','Catwalk','约曼迪  /  支路','SITE B  /  DETOUR',83,-84,ice,fade(t,.07,3.46))
   pin(p,[100,-4,129],'黑色护栏','Black railing','下方是岩坡','ROCKS BELOW',-97,-74,brass,fade(t,2.01,6.33))
   pin(p,[-92,29,-70],'洞口','Cave','沿岩坡向下','FOLLOW THE ROCKS',-29,83,mint,fade(t,4.4,8.21))
 }
 function gate(t){
   const inRoom=ramp(t,.17,2.36),lock=ramp(t,2.45,3.48)
   const p=camera([W*.5,H*.46],Math.min(W*.00204,H*.00237),-.11+.043*t,.834+.34*inRoom,[-21,0,12])
   grid(p,0,0,-48,316,27)
   deck(p,0,0,0,183,119,steel)
   for(const i of [-1,1]){
     deck(p,i*143,0,0,109,68,graphite)
     for(const j of [-1,1]){
       block(p,i*84,j*43,1,27,26,46,opal)
       const k=i<0?lock:1-lock
       block(p,i*84,j*(44-29*k),2,16,29,34,graphite)
       stroke(p,[i*84,j*(34-29*k),38],[i*84,j*(54-29*k),38],k>.5?rust:mint,2.36)
       for(let n=0;n<5;n++)block(p,n*25-50,j*57,1,23,8,13)
     }
   }
   for(const s of [1,-1]){
     for(let n=0;n<7;n++){
       const dx=-65+n*19
       stroke(p,[dx,32*s,2],[dx+5,32*s,2],ice,1.35)
     }
   }
   block(p,42,-37,2,22,19,26,lit)
   block(p,42,-37,28,15,8,5,clean)
   lamp(p,[42,-37,34],lock>.5?mint:brass,3)
   const g1=Array.from({length:4},(_,i)=>[i<2?-24:12,(i%2?15:-15),6])
   for(let i=0;i<4;i++){
     const h=interp([-116-(i<2?41:0),i%2?15:-15,7],g1[i],inRoom)
     actor(p(h),-.074,true,.79,i,mint)
   }
   pin(p,[42,-37,34],'闸门终端','Airlock terminal','队员到齐再操作','WAIT FOR YOUR TEAM',99,-74,brass,fade(t,0,3.47))
   pin(p,[-84,13,29],'外门关闭','Outer door','确认全员入闸','SEALED',-66,87,rust,ramp(t,2.23,2.85))
 }
 const pools=[[-140,20,62],[110,44,76],[8,-147,53]]
 function siteThreat(p,[x,y],bend,z,k){
   const strand=Array.from({length:17},(_,i)=>{
     const a=i/16
     return p([x+S(a*4.94+k)*22*a+bend*25*a,y+14*a*C(a*6+k),-1+z*a*(123+13*S(clock+k))])
   })
   path(strand,'#191025',16*z)
   path(strand,'#b13b46',12*z)
   path(strand,'#69213c',8*z)
   for(let i=0;i<strand.length;i++){
     const a=strand[i],r=limit((12-i*.32)*z,1.3,19)
     dot(a[0],a[1],r,'#431b2a')
     ring(a[0],a[1],r,rust,1.16,0,tau,r*.66)
     if(i%5===0){
       glow(a[0],a[1],19,brass,.58)
       dot(a[0],a[1],2.13*z,brass)
     }
   }
   const a=strand.at(-1)
   actor(a,Math.atan2(p([0,88])[1]-a[1],p([0,88])[0]-a[0]),false,1.13,k,rust)
   return a
 }
 function poolsView(t){
   const inRoom=ramp(t,0,2.11),shift=ramp(t,2.42,4.92),back=ramp(t,7.56,10.69)
   const p=camera([W*.507,H*.5],Math.min(W*.00151,H*.00171)*(1.05+.22*inRoom-.18*back),
     -.18+.068*t,.92-.38*shift+.51*back,[0,-29,4+32*shift])
   grid(p,0,0,-72,515,39)
   const rim=Array.from({length:107},(_,i)=>{
     const a=i*tau/107,b=1+.073*S(a*4)+.068*C(a*17)+.048*C(a*37)
     return [b*275*C(a),b*226*S(a)-9]
   })
   extrude(p,rim,-57,-6,{face:'#112f40',edge:'#467383b8',wall:'#0c2231'})
   for(let n=0;n<7;n++){
     const k=.81+.028*n
     contour(p,rim.map(([x,y])=>[x*k,y*k]),-4+n*3,'#95c9cf47',1.06)
   }
   for(let i=0;i<42;i++){
     const a=i*tau/42,z=.98+.074*C(i*12)
     const x=z*284*C(a),y=z*226*S(a)-8
     rocks(p,x,y,-36,48+13*C(i),45+14*S(i),81+33*S(17*a)+11*C(13*i))
   }
   for(let i=0;i<78;i++){
     const x=229*S(2.1*i),y=188*C(1.734*i)
     if((x/228)**2+(y/171)**2>1||pools.some(([u,v,z])=>Math.hypot(x-u,y-v)<z+6))continue
     stroke(p,[x,y,-3],[x+5+C(i*8)*5,y+3*C(2*i),-3],'#93c7d25b',1.31)
   }
   for(const [x,y,r] of pools){
     const rim=Array.from({length:58},(_,n)=>{
       const a=tau*n/58,b=r*(1+.09*S(a*5)+.11*C(a*7))
       return [x+b*C(a),y+b*S(a)]
     })
     const outer=rim.map(([u,v])=>[mix(x,u,1.09),mix(y,v,1.09)])
     extrude(p,outer,-9,2,graphite)
     contour(p,rim,3,'#65e5ed',1.68,'#124964')
     const origin=p([x,y,3])
     glow(origin[0],origin[1],r*origin[3],ice,.22,r*origin[3]*.73)
     for(let j=0;j<4;j++){
       const f=(clock*.31+j*.25)%1
       contour(p,oval(x,y,r*(.14+.78*f)),4,color(ice,.81*(1-f)),1.6)
     }
     for(let n=0;n<5;n++){
       const a=n*2.4+.37
       rocks(p,x+(r+16)*C(a),y+(r+16)*S(a),-6,14+10*S(n),17+9*C(a),22+15*S(n))
     }
   }
   const points=[[-58,38],[-14,118],[53,-40],[-76,-71]]
   const heads=[interp([pools[0][0],pools[0][1]],[pools[2][0],pools[2][1]],ramp(t,2.16,3.1)),pools[1]]
   const show=ramp(t,4.21,5.36)
   for(let i=0;i<4;i++){
     const xy=p(points[i]),who=i%2?interp(heads[0],heads[1],show):heads[0],h=p(who)
     actor(xy,Math.atan2(h[1]-xy[1],h[0]-xy[0]),true,.86,i)
   }
   const a=ramp(t,.33,1.2)*(1-ramp(t,1.83,2.35))+ramp(t,2.96,3.74)
   alpha(a,()=>siteThreat(p,heads[0],1,a,2))
   alpha(show,()=>siteThreat(p,heads[1],-1,show,5))
   pin(p,[pools[0][0],pools[0][1],0],'三处水池','Three pools','位置示意','SCHEMATIC',-91,-94,ice,fade(t,.16,3.78))
   pin(p,[pools[1][0],pools[1][1],80],'第二条约曼迪','Second Yormandi','保持间距','SPREAD OUT',93,-75,rust,fade(t,4.3,7.96))
   alpha(back,()=>{
     const q=p([0,11,51])
     target(q,31,brass)
     tag(q,word('约曼迪之眼','Yormandi eyes'),word('数量和交付地  /  查合约','COUNT AND DESTINATION IN CONTRACT'),78,-57,brass,back)
   })
 }
 function site(t) {
   const left=ramp(t,58.09,62.83),rise=ramp(t,56.83,59.89)
   const p=camera([W*.497,H*.49],Math.min(W*.00137,H*.00173)*(1.25-.25*left),
     -.345-.087*left,.412+.064*rise,[113-147*left,16,80-112*left])
   grid(p,0,0,-148,502,37)
   for(let j=0;j<15;j++)rocks(p,-393+49*j,-85,-125,61,103,78+73*C(j*.94))
   deck(p,141,33,117,91,189)
   block(p,176,52,118,32,55,28,opal)
   block(p,176,50,146,34,56,4,steel)
   lamp(p,[166,56,152],brass)
   for(const i of [-1,1])beam(p,142+i*35,-20,-83,163)
   stroke(p,[107,-20,158],[178,-20,158],ice,4.9)
   deck(p,106,0,-76,275,103)
   block(p,155,-24,-74,78,44,29,steel)
   block(p,155,-24,-45,50,31,9,opal)
   for(let j=0;j<3;j++){
     block(p,107+j*29,12,-76,25,15,19,orange)
     stroke(p,[101+j*29,11,-57],[113+j*29,11,-57],brass,1.76)
   }
   const z=mix(117,-75,rise)
   deck(p,141,-19,z,64,49,clean)
   for(let j=0;j<2;j++){
     const y=j?-9:26
     stroke(p,[-248,y,-73],[67,y,-73],'#aecad8',3.94)
     stroke(p,[-248,y,-79],[67,y,-79],'#50748a',2)
   }
   for(let j=0;j<20;j++)stroke(p,[63-16*j,-10,-75],[63-16*j,27,-75],'#94c9d392',1.25)
   const trans=ramp(t,60.73,63.87),x=mix(36,-203,trans)
   deck(p,x,9,-67,62,52,clean)
   deck(p,-271,0,-77,156,150)
   block(p,-278,-23,-77,120,95,36,steel)
   block(p,-287,-31,-41,98,77,28,steel)
   block(p,-292,-39,-13,85,62,31,opal)
   for(let j=0;j<7;j++)block(p,-291+j*12,44,-42-j*5,12,29,6,steel)
   const v=ramp(t,55.46,57.44),a=interp([141,113,122],[141,-19,122],v)
   const f=interp([141,-19,z+6],[36,9,-61],ramp(t,59.9,60.77))
   const pos=t<57.44?a:t<60.77?f:[x,9,-60]
   const pt=p(pos)
   const opts=[[141,113,122],[141,-19,122],[141,-19,-69],[36,9,-61],[-203,9,-61]].map(p)
   path(opts,'#5feba883',1.65,'',false,[9,6])
   const n=t<57.44?1:t<59.9?2:t<60.77?3:4
   path([...opts.slice(0,n),pt],mint,2.9)
   actor(pt,Math.atan2(pt[1]-opts[n-1][1],pt[0]-opts[n-1][0]),true,.95)
   pin(p,[176,51,151],'安保岗亭','Security','进门右手边','ON THE RIGHT',98,49,brass,fade(t,55.61,57.99))
   pin(p,[141,-19,z+1],'货运电梯','Freight lift','往下','DESCEND',-126,-57,mint,fade(t,56.41,59.97))
   pin(p,[154,-22,-35],'货检站','Cargo inspection','','',118,54,ice,fade(t,59.32,62.61))
   pin(p,[x,9,-69],'横移梯','Shuttle lift','货检站左侧','LEFT OF INSPECTION',15,96,mint,fade(t,60.17,64.79))
   pin(p,[-254,-1,17],'站点 B 主楼','Main building','海伯利安项目','PROJECT HYPERION',121,-77,brass,fade(t,61.97,64.92))
 }
 // A contract-specific closing card. It deliberately contains no invented
 // digits for the two codes and never implies that a live objective is done.
 function archive(t){
   const swap=ramp(t,67.53,70.38),s=Math.min(W*.00077,H*.00128)
   const x=W*.5,y=H*(portrait?.505:.483)
   const p=camera([x,y],s*(1.15-.08*swap),-.13+.033*(d.steady?0:t-65),.873+.17*swap,[0,0,19])
   grid(p,0,0,-140,767,74)
   const center=[0,0,64]
   for(let j=0;j<8;j++){
     const z=-141+j*25
     const col=j===4?lit:steel
     block(p,0,0,z,118,93,11,col,7)
     for(let i=0;i<9;i++)stroke(p,[-46+i*11,47,z+5],[-42+i*11,47,z+5],j===4?mint:ice,1.3)
     stroke(p,[-42,-26,z+12],[-42,26,z+12],ice,1.67)
     stroke(p,[37,-26,z+12],[37,26,z+12],ice,1.67)
   }
   for(const i of [-1,1]){
     const a=i<0?ramp(t,64.15,65.8):ramp(t,65.01,66.57)
     const ink=i<0?brass:ice
     const way=[[307*i,0,9],[151*i,0,9],[104*i,0,58],[0,0,64]]
     const q=p(way[0])
     alpha(a,()=>{
       const v=trace(p,way,swap,ink,false)
       dot(v[0],v[1],6,ink);glow(v[0],v[1],31,ink)
       for(let j=0;j<3;j++)ring(q[0],q[1],46+j*9,ink,1.24,clock*.54+j*2,clock*.54+j*2+4.12)
       ticks(q[0],q[1],56,45,tau,-clock*.133,ink,3,6,3)
       text(i<0?'A':'B',q[0],q[1],51,ink,'center',88,610,true)
       const xx=q[0],yy=q[1]+95
       text(i<0?word('工程翼楼','Engineering'):word('研究翼楼','Research'),xx,yy,portrait?31:25,white,'center',W*.24,540)
       text(i<0?word('反应物代码','Reactant code'):word('催化剂代码','Catalyst code'),xx,yy+36,portrait?23:20,ink,'center',W*.226,610)
     })
   }
   const q=p(center)
   alpha(swap,()=>{
     target(q,42,mint)
     glow(x,y,212,mint,.2)
     tag(q,word('约里特实验室','Jorrit’s lab'),word('站点 B  /  取回记录','SITE B  /  RETRIEVE DATA'),portrait?83:136,-97,mint,1)
   })
   const top=H*(portrait?.254:.217)
   const dossier=word('仅限  /  海伯利安项目','PROJECT HYPERION  /  ONLY')
   text(dossier,x,top,portrait?32:25,brass,'center',W*.57,630,true)
   text('#JD10285    /    HOCKROW',x,top+38,portrait?19:16,ice,'center',W*.52,570,true)
 }
 const list=[surface,lobby,power,core,section,labs,t=>section(t,true),site,archive,trench,gate,poolsView]
 const headers=[
  ['玛瑙设施','Onyx','ASD   /   ONYX'],
  ['大厅','Lobby','01  /  LOBBY'],
  ['工程翼楼','Engineering','A  /  CONDENSERS'],
  ['能源核心','Power core','A  /  GANTRIES'],
  ['研究翼楼','Research','B  /  SUBLEVELS'],
  ['异星科技','Xenotech','B  /  STAIRWELL'],
  ['中庭电梯','Atrium lift','B  /  EXPRESS'],
  ['站点 B','Site B','SITE B   /   TRANSIT'],
  ['约里特卷宗','Jorrit Dossier','INVESTIGATION'],
  ['约曼迪  /  洞口','Yormandi  /  Cave','SITE B  /  DETOUR'],
  ['约曼迪  /  闸门','Yormandi  /  Airlock','CAVE  /  ACCESS'],
  ['约曼迪  /  洞穴','Yormandi  /  Pools','CAVE  /  TARGET']
 ]
 return (t,size)=>{
   ;({W,H,portrait}=size);clock=d.clock
   haze()
   const last=event.steps.length-1
   for(const [i,step] of event.steps.entries()){
     const {start,finish,scene,from,to}=step
     if(t<start-.42||t>finish+.42)continue
     const fadeIn=i===0?1:ramp(t,start-.42,start+.42)
     const fadeOut=i===last?1:ramp(t,finish+.42,finish-.42)
     const local=mix(from,to,limit((t-start)/(finish-start)))
     alpha(fadeIn*fadeOut,()=>list[scene](local))
   }
   vignette(.59)
   for(const [i,step] of event.steps.entries()){
     const {start,finish,scene}=step
     if(t<start-.04||t>finish+.02)continue
     const [cn,en,over]=headers[scene]
     const fadeIn=i===0?ramp(mix(step.from,step.to,limit((t-start)/(finish-start))),4.25,4.84):ramp(t,start-.04,start+.42)
     const fadeOut=i===last?1:ramp(t,finish+.02,finish-.41)
     if(fadeIn*fadeOut>.01)heading(String(i+1).padStart(2,'0'),cn,en,over,fadeIn*fadeOut)
   }
   const edge=W*.948-d.rightGap
   text(word('路线示意','SCHEMATIC'),edge,H*.083,portrait?20:17,'#94cbd9','right',W*.235,580)
   chevrons(edge-42,H*.083+20,6,'#83d1c6af',6,6,8)
   hud()
 }
}
const overview=compile('overview')
window.SLMissionFilm?.register('onyx',{...overview,variant})
})()
