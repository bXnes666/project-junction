(async()=>{
 const r={};
 const d=await claude.use('desktop');
 r.utf8=await d.fs.readFile('/tmp/jt/x.jsonl','utf8');
 const b=await d.fs.readFile('/tmp/jt/x.jsonl'); r.bytes=b.length+':'+(b instanceof Uint8Array);
 r.stat=await d.fs.stat('/tmp/jt/x.jsonl');
 r.dir=await d.fs.readdir('/tmp/jt');
 await d.fs.writeFile('/tmp/jt/w.txt','hi'); r.wrote=await d.fs.readFile('/tmp/jt/w.txt','utf8');
 try{await d.fs.stat('/tmp/jt/nope')}catch(e){r.err=e.message.slice(0,60)}
 r.perm=await d.permissions.state('full-access');
 await d.window.place({width:700,height:500}); r.bounds=await d.window.getBounds();
 r.db=await claude.use('db');
 r.dl=!!(await claude.use('downloads'));
 return r})()
