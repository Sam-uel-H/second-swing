const {chromium}=require('playwright-core')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

// Offline only. A temporary Chrome profile is created by Playwright for each run.
module.exports=async function run(task){
  const errors=[],outside=[]
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync']})
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768},offline:true,acceptDownloads:false})
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))outside.push(r.url())})
    await page.goto(pathToFileURL(path.resolve('docs','index.html')).href)
    await task(page)
    if(outside.length||errors.length)throw Error(JSON.stringify({outside,errors}))
    console.log('PASS No outbound requests or page errors')
  }finally{await browser.close()}
}
