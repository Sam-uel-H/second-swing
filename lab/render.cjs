// Optional source for the authored demo assets. No browser tool is needed to run the app.
  const {chromium}=require('playwright-core')
  const fs=require('node:fs')
  const path=require('node:path')
  const {spawn}=require('node:child_process')
  const {once}=require('node:events')
  const {pathToFileURL}=require('node:url')
  async function render(){
    const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-background-networking']})
    const twin=process.argv.includes('--pair')
    const output=process.argv[2]||'canyon-r02.mp4'
    try{
      if(fs.existsSync(output))throw Error('Choose a new destination')
      const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
      await page.goto(pathToFileURL(path.join(__dirname,twin?'two-takes.html':'illustration.html')).href)
      const ff=spawn(process.env.FFMPEG||'ffmpeg',['-n','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','png','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-preset','fast','-crf','15','-movflags','+faststart',output],{windowsHide:true,stdio:['pipe','ignore','inherit']})
      const done=once(ff,'exit')
      try{
        for(let frame=0;frame<210;frame++){
          const data=await page.evaluate(f=>{
            window.paint(Math.round((f/30-2)*1000)/1000)
            return document.querySelector('canvas').toDataURL().split(',')[1]
          },frame)
          if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain')
        }
      }finally{ff.stdin.end()}
      if((await done)[0]!==0)throw Error('Encoding failed')
      console.log('Rendered 7 seconds of invented motion, 30 frames per second')
    }finally{await browser.close()}
  }
  render().catch(e=>{console.error(e.message);process.exitCode=1})
