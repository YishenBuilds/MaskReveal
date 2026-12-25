// Interface text. The language follows the system unless the visitor picks one;
// the choice is kept in a cookie because the local port changes on every launch.
const table={
 zh:{
  pageTitle:'口罩背后 · 视频工作台',brand:'口罩背后',subtitle:'视频工作台',info:'使用与费用',switch:'English',
  title:'制作你的短片',intro:'上传同一个人的 1 至 5 张口罩照，<br>让 AI 想象三种不同的表情。',
  drop:'选择或拖入照片',formats:'JPG、PNG、HEIC、WebP · 每张 20 MB 内',addRef:'添加参考照',full:'已添加 5 张照片',
  mainHint:'点照片设为主图',demoHint:'示例照片 · 本机试做',pickHint:'点击缩略图设为主图',firstHint:'首张为主图，可继续添加参考照',
  restored:'已恢复上次任务 · 保留已生成的图片',switchFormat:'可切换画幅，无需重新生图',
  clear:'清空',output:'输出画幅',fps:'MP4 · 30 帧/秒',wide:'横屏 16∶9',tall:'竖屏 9∶16',
  make:'一键生成视频',making:'正在制作…',retry:'重试未完成的步骤',saveVideo:'保存视频',
  composeWide:'用已有图片合成横屏',composeTall:'用已有图片合成竖屏',demo:'用示例照片试做',
  cancel:'取消',privacy:'请使用本人或已获授权的照片。生成时照片会发送至 OpenAI，使用当前 Codex 额度。视频在本机合成。',
  original:'原片预览',result:'成片预览',empty:'选好照片并生成后，成片会显示在这里。',
  spots:['原图','双眼','轮廓','揭晓','三选一'],
  calibrate:'在照片上从左到右点选两个瞳孔',undo:'重新选点',disclaimer:'AI 模拟，仅呈现可能的样貌。',save:'保存 MP4',
  photo:'照片',main:'主图',ref:'参考',
  maxFive:'最多 5 张，清空后可以重新选择。',badFile:'请选择 20 MB 以内的 JPG、PNG、HEIC 或 WebP。',
  offline:'本地服务已关闭，请重新打开应用。',connect:'连接失败',failed:'生成失败，请重试。',cancelled:'已取消',
  preparing:'正在准备照片',animating:'准备动画与字幕',animationFailed:'动画加载失败，请重试。',memory:'浏览器内存不足，请重试。',
  frame:p=>'合成第 '+p.n+' / 960 帧',elsewhere:'正在其他页面中合成…',
  fileName:p=>'口罩背后_'+(p.tall?'竖屏':'横屏')+'.mp4',
  redoTitle:'单张重做',redoCost:'每重做一张消耗 1 次生图',redo:'重做',
  names:{A:'浅浅笑',B:'没在笑',C:'抿嘴笑'},
  askA:'B、C 是以现在这张 A 为底做的。只重做 A 时，B、C 保持不变。',
  onlyA:'只重做 A（1 次生图）',allThree:'A、B、C 一起重做（3 次生图）',
  askOne:p=>'重新生成 '+p.letter+'，消耗 1 次生图。失败时保留现在这张。',start:'开始重做',
  envReady:'环境检测通过',envMissing:p=>'环境检测：'+p.n+' 项需要处理',envAgain:'重新检测',envChecking:'正在检测环境…',
  env:{
   node:['Node.js 22 或更高','安装 Node.js：brew install node'],
   ffmpeg:['FFmpeg 和 ffprobe','安装 FFmpeg：brew install ffmpeg'],
   codex:['Codex CLI','安装 Codex CLI：brew install --cask codex'],
   login:['Codex 登录状态','打开“终端”，运行 codex login，然后点“重新检测”'],
   helper:['照片处理组件','重新运行安装脚本 scripts/install.sh'],
   browser:['浏览器画面滤镜','请改用 Chrome 打开本页网址，否则视频里的柔化边缘会丢失']
  },
  helpTitle:'使用与费用',close:'关闭',
  help:[
   ['如何选照片？','选一张双眼清楚、单人近正面的口罩照。第一张决定构图，其余照片只提供参考。主图会裁为 3∶4，横向大合照请先裁成单人照。'],
   ['生成一次需要多少额度？','先生成 A，再用 A 的脸部特写制作 B 和 C，共三次图像编辑；单张重做每张一次。消耗取决于图片和账户方案。示例试做、预览、切换画幅和切换语言不再生图。重试会补生成缺失的图片。'],
   ['照片存放在哪里？','点击生成后，图片发送至 OpenAI。请保持页面打开，完成后及时保存视频。临时目录按表情记录处理状态和错误类别。清空会移除本次本地工作文件，Codex 自身的生成图记录会保留。取消无法撤回已提交的请求。'],
   ['需要哪些条件？','这台 Mac 上的 Codex 需已登录且有生图额度。请保持网络连接，并预留约 2 GB 磁盘空间。遮挡严重、侧脸或光线过暗时可能需要手动选点或换图。建议用 Chrome 打开本页。']
  ]
 },
 en:{
  pageTitle:'MaskReveal · Video studio',brand:'MaskReveal',subtitle:'Video studio',info:'Help & usage',switch:'中文',
  title:'Make your video',intro:'Upload 1–5 masked photos of one person <br>and let AI imagine three expressions.',
  drop:'Choose or drop photos',formats:'JPG, PNG, HEIC, WebP · up to 20 MB each',addRef:'Add reference photos',full:'5 photos added',
  mainHint:'Click a photo to make it main',demoHint:'Example photo · runs locally',pickHint:'Click a thumbnail to make it main',firstHint:'First photo is main; you can add more',
  restored:'Previous task restored · finished images kept',switchFormat:'Switch format without new images',
  clear:'Clear',output:'Format',fps:'MP4 · 30 fps',wide:'Wide 16:9',tall:'Tall 9:16',
  make:'Generate video',making:'Working…',retry:'Retry unfinished steps',saveVideo:'Save video',
  composeWide:'Compose wide from saved images',composeTall:'Compose tall from saved images',demo:'Try the example photo',
  cancel:'Cancel',privacy:'Only use photos of yourself or of someone who agreed. Generating sends the photos to OpenAI and uses your Codex allowance. The video is composed on this computer.',
  original:'Preview',result:'Your video',empty:'Choose a photo and generate; your video will appear here.',
  spots:['Photo','Eyes','Outline','Reveal','Pick one'],
  calibrate:'Click the two pupils, left one first',undo:'Start over',disclaimer:'AI simulation; only one possible look.',save:'Save MP4',
  photo:'Photo',main:'Main',ref:'Ref',
  maxFive:'Up to 5 photos. Clear to start over.',badFile:'Choose JPG, PNG, HEIC or WebP files up to 20 MB.',
  offline:'The local service has stopped. Open the app again.',connect:'Connection failed',failed:'Generation failed. Please retry.',cancelled:'Cancelled',
  preparing:'Preparing photos',animating:'Preparing animation and captions',animationFailed:'The animation failed to load. Please retry.',memory:'The browser ran out of memory. Please retry.',
  frame:p=>'Composing frame '+p.n+' / 960',elsewhere:'Composing in another tab…',
  fileName:p=>'MaskReveal_'+(p.tall?'tall':'wide')+'.mp4',
  redoTitle:'Redo one image',redoCost:'Each redo uses 1 image generation',redo:'Redo',
  names:{A:'Soft smile',B:'No smile',C:'Closed smile'},
  askA:'B and C were made from the current A. If you redo only A, they stay as they are.',
  onlyA:'Redo A only (1 generation)',allThree:'Redo A, B and C (3 generations)',
  askOne:p=>'Regenerate '+p.letter+' using 1 image generation. The current image is kept if it fails.',start:'Redo now',
  envReady:'This computer is ready',envMissing:p=>'Setup check: '+p.n+' item'+(p.n>1?'s need':' needs')+' attention',envAgain:'Check again',envChecking:'Checking this computer…',
  env:{
   node:['Node.js 22 or later','Install Node.js: brew install node'],
   ffmpeg:['FFmpeg and ffprobe','Install FFmpeg: brew install ffmpeg'],
   codex:['Codex CLI','Install Codex CLI: brew install --cask codex'],
   login:['Signed in to Codex','Open Terminal, run codex login, then click “Check again”'],
   helper:['Photo helper','Run scripts/install.sh again'],
   browser:['Browser canvas filters','Open this page address in Chrome, otherwise soft edges are lost in the video']
  },
  helpTitle:'Help & usage',close:'Close',
  help:[
   ['Which photo works best?','One person, masked, nearly facing the camera, with both eyes clearly visible. The first photo sets the framing; the others are reference only. The main photo is cropped to 3:4, so crop group shots to one person first.'],
   ['How much allowance does it use?','A is generated first, then B and C are made from a close-up of A: three image edits. Redoing one image uses one more each time. Actual consumption depends on the image and your plan. The example, previews, switching format and switching language generate nothing. Retry only creates what is missing.'],
   ['Where do my photos go?','Clicking Generate sends the photos to OpenAI. Keep this page open and save the video when done. A temporary folder records the status and error type for each expression. Clear removes this task’s local files; Codex keeps its own record of generated images. Cancel cannot recall a request already sent.'],
   ['What do I need?','Codex signed in on this Mac with image generation available, a network connection and about 2 GB of free disk. Heavy occlusion, profile views or low light may require clicking the pupils by hand or another photo. Chrome is recommended for this page.']
  ]
 }
}
const saved=document.cookie.match(/(?:^|; )lang=(zh|en)/)?.[1]
export let lang=saved||(navigator.language.toLowerCase().startsWith('zh')?'zh':'en')
export function setLang(next){
 lang=next
 document.cookie='lang='+next+'; path=/; max-age=31536000; SameSite=Strict'
}
export function t(key,params){
 const v=table[lang][key]
 return typeof v==='function'?v(params):v
}
export function applyText(){
 document.documentElement.lang=lang==='zh'?'zh-CN':'en'
 document.title=t('pageTitle')
 for(const el of document.querySelectorAll('[data-i18n]'))el.innerHTML=t(el.dataset.i18n)
 const help=document.getElementById('topics')
 help.replaceChildren(...t('help').flatMap(([q,a])=>{
  const h=document.createElement('h3'),p=document.createElement('p')
  h.textContent=q;p.textContent=a
  return [h,p]
 }))
}
