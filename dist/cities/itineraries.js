export const itineraries = {
  nanjing: [
    {title:'城门到秦淮河', description:'先上中华门看瓮城的进深，再去夫子庙一带，从河岸回看城墙所在的老城。', stops:['zhonghua-gate','fuzimiao-qinhuai']},
    {title:'沿钟山看两种纪念建筑', description:'明孝陵的神道与中山陵的台阶各有一条主轴。各自留出进出景区和走坡路的时间。', stops:['ming-xiaoling','sun-yat-sen-mausoleum']},
  ],
  chengdu: [
    {title:'从三国祠院到浣花溪', description:'武侯祠看君臣祠庙的布局，杜甫草堂沿水和竹林慢走。两处之间留一段接驳。', stops:['wuhou-shrine','du-fu-cottage']},
    {title:'茶馆和街巷', description:'在人民公园坐下来喝茶，再沿街走到宽窄巷子，从主街转进支巷看院门。', stops:['peoples-park','kuanzhai-alleys']},
  ],
  xian: [
    {title:'从城墙到钟楼', description:'先在城墙上辨认南北中轴，下城后可以看碑林，再去钟鼓楼一带逛街。', stops:['xian-city-wall','beilin-museum','bell-drum-towers']},
    {title:'骊山与秦陵', description:'兵马俑优先看坑位与展陈，华清宫则适合读骊山山势和宫苑。分别核对入场和两处之间的接驳。', stops:['terracotta-army','huaqing-palace']},
  ],
  chongqing: [
    {title:'解放碑下到嘉陵江', description:'从解放碑所在的高处往洪崖洞走，沿台阶看山城的层次，再在江边回望吊脚楼。', stops:['jiefangbei','hongyadong']},
    {title:'从坡地公园到立体交通', description:'鹅岭公园适合看地形，李子坝从开放观景区看列车穿楼。到长江索道前再按当天排队决定是否乘坐。', stops:['eling-park','liziba','yangtze-river-cableway']},
  ],
  luoyang: [
    {title:'龙门两岸与关林', description:'先为龙门石窟留足河谷步行时间，逛完再接关林院落。往返市区和各入口分别安排。', stops:['longmen-grottoes','guanlin']},
    {title:'从王城车马到隋唐城门', description:'用天子驾六理解地下遗址，再到应天门看都城轴线，最后走到丽景门附近的老街。', stops:['tianzijialiu-museum','yingtian-gate','lijing-gate']},
  ],
  wuhan: [
    {title:'看长江大桥的两岸', description:'从武昌黄鹤楼看江城轮廓，下到桥边，再视当天交通去汉阳晴川阁换一个角度。', stops:['yellow-crane-tower','wuhan-yangtze-river-bridge','qingchuan-pavilion']},
    {title:'听编钟、走东湖', description:'先给湖北省博的重点陈列留时间。出馆后接东湖一段岸线，按体力决定走多远。', stops:['hubei-provincial-museum','east-lake']},
  ],
  guangzhou: [
    {title:'老城的祠、寺与王墓', description:'陈家祠看雕饰，六榕寺看塔与街巷的尺度，王墓展区把视线再往地下的南越国移。', stops:['chen-clan-academy','six-banyans','nanyue-king-tomb']},
    {title:'珠江两岸的城市线', description:'白天在广东省博看展，之后换到珠江对岸看广州塔。以地铁、步行桥或当日开放交通换岸。', stops:['guangdong-museum','canton-tower']},
  ],
  changsha: [
    {title:'从学宫上岳麓山', description:'先在书院看讲堂和院落，再按体力挑岳麓山步道。读完书院再上山，景点之间更好串。', stops:['yuelu-academy','yuelu-mountain']},
    {title:'老街到湘江', description:'从天心阁看城墙高差，去太平老街挑一处小吃，最后沿湘江到杜甫江阁看日色。', stops:['tianxin-pavilion','taiping-old-street','du-fu-river-pavilion']},
  ],
  shanghai: [
    {title:'园林、街巷与外滩', description:'豫园看假山和院落，之后走到外滩，用一段沿江步行看浦西建筑和对岸天际线。', stops:['yu-garden','the-bund']},
    {title:'从石库门到梧桐区', description:'新天地了解石库门街坊，再到武康路看不同住宅立面。串联需给街区之间留一小段接驳。', stops:['xintiandi','wukang-road']},
  ],
  hangzhou: [
    {title:'沿西湖走到雷峰塔', description:'从曲院风荷进入苏堤，顺着桥和湖湾走到南岸。想再看一个高处视角，可接雷峰塔。', stops:['su-causeway','leifeng-pagoda']},
    {title:'飞来峰和西湖茶山', description:'飞来峰先看崖壁造像，灵隐一带走毕再去双峰馆区。把石窟与茶园拆成两段逛。', stops:['lingyin-temple','tea-museum']},
  ],
  suzhou: [
    {title:'两座园林尺度之间', description:'先看拙政园的曲折水面，再到苏博本馆读建筑如何回应园林。最后沿平江路水巷慢走。', stops:['humble-administrators-garden','suzhou-museum','pingjiang-road']},
    {title:'西城园林与古街', description:'留园适合细看门洞和廊道，虎丘留时间走坡路。从虎丘或山塘街一端折返，按脚力截取古街。', stops:['lingering-garden','tiger-hill','shantang-street']},
  ],
  xiamen: [
    {title:'启航前后看看老街', description:'中山路适合步行吃点心。去鼓浪屿要按所选航班核对登船码头与返航安排，白天和夜间可能从不同码头上船。', stops:['zhongshan-road','gulangyu']},
    {title:'寺院到环岛海岸', description:'从南普陀读山脚院落，去胡里山炮台看海防，再视体力延伸到曾厝垵。要入厦大时单独核对校园开放。', stops:['nanputuo-temple','hulishan-fort','zengcuoan']},
  ],
  qingdao: [
    {title:'老城的屋顶和码头', description:'从栈桥看海湾，到总督楼旧址附近读坡街细节，再上信号山辨认红瓦与港口。', stops:['zhanqiao','german-governor-residence-museum','signal-hill']},
    {title:'从八大关走向东部海岸', description:'先在八大关串几条林荫街，再去五四广场或小麦岛换一个海边视角。长距离海岸段可以分段接驳。', stops:['badaguan','may-fourth-square','xiaomai-island']},
  ],
  shenzhen: [
    {title:'城市中轴的两个高度', description:'先上莲花山看市民中心一带的城市轴线，再去深圳博物馆历史民俗馆读这片街区怎样形成。', stops:['lianhuashan-park','shenzhen-museum-history-folk-culture']},
    {title:'旧城、厂房与海湾', description:'南头古城看城址和巷网，华侨城创意园看厂房改用，再按日落和路程选择深圳湾公园一段。', stops:['nantou-ancient-city','oct-loft','shenzhen-bay-park']},
  ],
  tianjin: [
    {title:'租界街巷与旧居', description:'先在五大道挑几条连续的小路，再去静园或瓷房子看室内细节，步行段和入馆段分开安排。', stops:['wudadao','jingyuan','porcelain-house']},
    {title:'沿海河找三个街区', description:'从解放北路的历史街区走向海河，换岸看意大利风情区，再按脚力去古文化街。', stops:['jiefang-north-road','italian-style-town','ancient-culture-street']},
  ],
  harbin: [
    {title:'砖墙、商街与松花江', description:'先在圣索菲亚教堂看砖雕与穹顶，再沿中央大街走到防洪纪念塔。冬日可以穿插室内休息。', stops:['saint-sophia-cathedral','central-street','flood-control-monument']},
    {title:'去松北看雪景和曲线建筑', description:'太阳岛可看开阔水岸，哈尔滨大剧院适合看建筑与湿地的关系。冰雪大世界仅在开放季另行安排。', stops:['sun-island','harbin-grand-theatre','ice-and-snow-world']},
  ],
  kunming: [
    {title:'翠湖边的旧昆明', description:'沿翠湖看湖堤和树荫，就近进讲武堂旧址。想接市区饭和街景，再去金马碧鸡坊。', stops:['green-lake-park','yunnan-military-academy','jinma-biji-archways']},
    {title:'官渡的一馆一街', description:'在云南省博按主题选展，再到官渡古镇看塔和街巷。馆内步行和街区小吃可以彼此换节奏。', stops:['yunnan-provincial-museum','guandu-old-town']},
  ],
  dali: [
    {title:'在古城与三塔之间', description:'从古城街巷读城墙和街道，再到三塔看苍山作背景时的塔群比例。', stops:['dali-old-town','chongsheng-three-pagodas']},
    {title:'从村落走到洱海', description:'在喜洲看院落与田野，再选才村或龙龛一段湖岸。村与湖之间预留接驳，湖边按当天风势调节步行长度。', stops:['xizhou','caicun','longkan-wharf']},
  ],
  lijiang: [
    {title:'四方街到木府和狮子山', description:'沿古城水巷去木府读院落，最后视体力上狮子山，从万古楼俯看屋顶。', stops:['sifang-square','mu-mansion','wangu-pavilion']},
    {title:'雪山高处与蓝月谷', description:'先核对雪山索道和高处天气。下到蓝月谷后选一段谷底开放步道，给索道与接驳留时间。', stops:['jade-dragon-snow-mountain','blue-moon-valley']},
  ],
  sanya: [
    {title:'海岸散步和鹿回头', description:'在大东海先看海湾，鹿回头留给想俯看城市海岸的人，最后按住处就近接三亚湾。', stops:['dadonghai','luhuitou','sanya-bay-coconut-dream-corridor']},
    {title:'城市西边的两段海岸', description:'先按开放范围走天涯海角，再去南山文化旅游区。两地各自占用步行时间，可按兴趣择一加长。', stops:['tianya-haijiao','nanshan-cultural-tourism-zone']},
  ],
  quanzhou: [
    {title:'从开元寺走到南门', description:'从开元寺看石塔，转到府文庙与清净寺，最后把天后宫一带作为南门方向的收尾。', stops:['kaiyuan-temple','confucian-temple','qingjing-mosque','tianhou-temple']},
    {title:'古桥与山岩的海贸记忆', description:'先看洛阳桥与河海相接的工程位置，再到九日山读祈风石刻。两个郊外点之间按当天交通接驳。', stops:['luoyang-bridge','jiuri-mountain']},
  ],
  fuzhou: [
    {title:'台门巷道与西湖', description:'在三坊七巷辨认台门，再进林则徐纪念馆。想留出一段水边休息，可把西湖接在后面。', stops:['three-lanes-seven-alleys','lin-zexu-memorial','fuzhou-west-lake']},
    {title:'闽江两岸的商埠街巷', description:'上下杭看街与河的关系，烟台山沿坡穿几条巷。两岸之间借公共过江路线接驳。', stops:['shangxiahang','yantai-hill']},
  ],
  guilin: [
    {title:'城内从山腹走到江边', description:'先在靖江王城看独秀峰，随后到象鼻山辨认江湾和山体，两处都可切成短步行。', stops:['jingjiang-palace','elephant-trunk-hill']},
    {title:'阳朔两种尺度的水景', description:'兴坪看漓江大转弯，遇龙河看桥和田园低处，最后到西街用餐。各水边入口之间需换乘。', stops:['li-river','yulong-river','yangshuo-west-street']},
  ],
  zhangjiajie: [
    {title:'武陵源高处峰林与谷底', description:'在天子山、袁家界挑高处观景，金鞭溪留给想贴着谷底走的人。按当天入口与景区接驳选择上下山。', stops:['tianzi-mountain','yuanjiajie','golden-whip-stream']},
    {title:'从武陵源镇到洞湖', description:'宝峰湖与黄龙洞分别看水面和地下洞厅，预留两处之间的交通。天门山的入口在市区，适合另排。', stops:['baofeng-lake','yellow-dragon-cave']},
  ],
  guiyang: [
    {title:'南明河与老城高处', description:'看甲秀楼临水，再去文昌阁读老城高差。想延伸到纪念场所，可接扶风山阳明祠。', stops:['jiaxiu-tower','wenchang-pavilion','yangming-shrine']},
    {title:'从花溪水岸到青岩古镇', description:'从花溪公园的一段河岸走起，随后换乘去青岩看城门、石板路和院落，返程前在古镇吃一顿。', stops:['huaxi-park','qingyan-ancient-town']},
  ],
  jinan: [
    {title:'从泉群走到湖面', description:'趵突泉与五龙潭先比较泉眼和水色，再去大明湖读湖面与旧城的尺度。', stops:['baotu-spring','five-dragon-pool','daming-lake']},
    {title:'山上看全城，馆里看齐鲁', description:'千佛山挑一段适合体力的上坡路。想补地方史，换乘去山东博物馆，提前看当日入馆安排。', stops:['thousand-buddha-mountain','shandong-museum']},
  ],
  shenyang: [
    {title:'盛京旧城的前后院', description:'先用沈阳故宫读清初宫殿布局，再步行至张氏帅府看近代住宅的尺度变化。', stops:['mukden-palace','zhang-legacy']},
    {title:'从车站到中山广场', description:'从沈阳站东广场和街道轴线出发，接中山广场的放射街网。想继续看东北近代史可再换乘去“九·一八”历史博物馆。', stops:['shenyang-railway-station','zhongshan-square','september-18-museum']},
  ],
  dalian: [
    {title:'从老广场走到港口街巷', description:'在中山广场沿外圈辨认立面，再到俄罗斯风情街看坡路和港区历史。', stops:['zhongshan-square','russian-street']},
    {title:'旅顺的馆和山', description:'旅顺博物馆适合读城市近代史，再到白玉山换高处视角。大连市区与旅顺分开估算接驳。', stops:['lushun-museum','baiyu-hill']},
  ],
  lanzhou: [
    {title:'从铁桥走到白塔山', description:'在南岸先看中山桥全貌，过河再上白塔山。下山后到西关一带，接一段街巷和牛肉面。', stops:['zhongshan-bridge','baita-mountain','xiguan-mosque']},
    {title:'从馆藏到黄河岸线', description:'在甘肃省博看铜奔马和彩陶，再到黄河母亲雕塑附近观察两岸地形，最后择一段河岸或水车博览园。', stops:['gansu-museum','yellow-river-mother','waterwheel-expo-park']},
  ],
  jingdezhen: [
    {title:'从窑址到当代陶瓷街区', description:'御窑博物馆读生产和考古，陶溪川看陶瓷工业空间怎样再用，逛市集以当天开放为准。', stops:['imperial-kiln-museum','taoxichuan']},
    {title:'从原料山到常走的水路', description:'高岭看瓷土来处，东埠看码头，瑶里看沿水村落。郊区点分段接驳，现场步行各自取一段。', stops:['gaoling-kaolin-mine','dongbu-wharf','yaoli-old-town']},
  ],
  yangzhou: [
    {title:'沿瘦西湖走到蜀冈', description:'从瘦西湖看桥与水面层次，出园后愿意再上坡可接大明寺。先确定湖边进出方向。', stops:['slender-west-lake','daming-temple']},
    {title:'穿过盐商园林与老街', description:'个园看四季叠石，出门接东关街。想看另一类住宅与复道回廊，可以再走到何园。', stops:['ge-garden','dongguan-street','he-garden']},
  ],
  shaoxing: [
    {title:'从课本到宋园水巷', description:'从鲁迅故里的书屋和后园走向沈园，再到八字桥观察街沿河高差。', stops:['lu-xun-native-place','shen-garden','bazi-bridge']},
    {title:'两处临水的山石景观', description:'东湖看旧采石形成的水面，柯岩看石壁与后来的景区组合。两段都可选船或地面步行，按当日服务决定。', stops:['east-lake','keyan']},
  ],
  ningbo: [
    {title:'从藏书楼走到港城水岸', description:'在天一阁看藏书建筑，接鼓楼附近街巷，傍晚再到老外滩沿江走。', stops:['tianyi-pavilion','drum-tower','old-bund']},
    {title:'城市博物馆与东钱湖', description:'馆内先选港城史或民俗一条展线，之后换乘去东钱湖，在岸边挑一段走。', stops:['ningbo-museum','dongqian-lake']},
  ],
  nanchang: [
    {title:'阁、街区和纪念馆', description:'先从江边看滕王阁，再经万寿宫街巷去八一起义纪念馆。把沿江、站着看展和吃饭分开歇息。', stops:['tengwang-pavilion','wanshou-palace','uprising-memorial']},
    {title:'省博与海昏侯遗址', description:'省博先看江西历史的一条线，海昏侯遗址另留郊外交通和站立看展时间。想读汉代生活可以先做主题取舍。', stops:['jiangxi-museum','haihunhou-site']},
  ],
  hefei: [
    {title:'老城湖岸与步行街', description:'先从包公园湖边读祠园的空间，再沿老城街区看李鸿章故居，逍遥津留给想走一段公园的人。', stops:['bao-park','li-hongzhang-residence','xiaoyaojin-park']},
    {title:'旧航站楼与巢湖岸', description:'在骆岗公园看旧机场改造，之后去渡江战役纪念馆和巢湖边。两段之间提前选接驳。', stops:['luogang-park','yangtze-crossing-memorial']},
  ],
  huangshan: [
    {title:'在两个徽州村落看水和门', description:'宏村看南湖与月沼，西递看牌坊、祠堂和进深窄巷。村与村分开接驳，走路留在村中。', stops:['hongcun','xidi']},
    {title:'从老街到州城石坊', description:'屯溪老街看商埠街面，再到徽州古城读石坊与府城。想补宗族建筑，可延伸到棠樾。', stops:['tunxi-old-street','huizhou-ancient-city','tangyue-paifang']},
  ],
  shantou: [
    {title:'沿开埠老城读骑楼', description:'小公园先看放射街网和骑楼，再去汕头市博物馆读侨乡与本地工艺。馆和老城之间留一段换乘。', stops:['xiaogongyuan','shantou-museum']},
    {title:'从海湾走到南澳史迹', description:'青澳湾挑一段海岸，南澳总兵府看海防与岛上行政。岛内与往返汕头各自留交通时间。', stops:['qingao-bay','nanao-headquarters']},
  ],
  nanning: [
    {title:'邕江边的老城散步', description:'三街两巷先看街巷尺度，再去人民公园换一段绿荫步行。想继续看地方史，可安排一次室内省级展馆。', stops:['three-streets-two-alleys','peoples-park','guangxi-museum']},
    {title:'青秀山与邕江东段', description:'青秀山按入口选择开放接驳和步道，想接附近馆院就预留广西民族博物馆或南宁孔庙的参观时间。', stops:['qingxiu-mountain','guangxi-ethnic-museum','confucian-temple']},
  ],
  dunhuang: [
    {title:'看窟区，再到沙丘', description:'莫高窟按预约批次进入，去月牙泉另留沙丘步行和回程交通。两处入口分别导航。', stops:['mogao-caves','crescent-lake']},
    {title:'关城与汉长城', description:'玉门关看方盘城的位置，汉长城看不同材料留下的墙线。两处在西线，留足往返市区的时间。', stops:['yumen-pass','han-great-wall']},
  ],
  hohhot: [
    {title:'沿归化旧城看三类院落', description:'在大召看召庙轴线，再到五塔寺看塔与石刻，清真大寺一带接宽巷子找焙子与甜汤。', stops:['dazhao-temple','five-pagoda-temple','great-mosque']},
    {title:'从草原通史到丰州白塔', description:'内蒙古博物院新馆优先挑一条展线，去丰州故城看白塔时再把视角转向辽金元的城市。', stops:['inner-mongolia-museum','wanbu-huayanjing-pagoda']},
  ],
};
