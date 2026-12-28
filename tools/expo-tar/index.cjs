// Expo 54 pipes its prebuild template into extract(). tar 8 takes an input
// stream instead. Wait for the entire extraction before resolving the writer.
const {Writable, PassThrough}=require('node:stream');
const tar=require('tar-core');
function extract(options,files) {
  if(options.file || options.input) return tar.extract(options,files);
  const input=new PassThrough();
  const done=tar.extract({...options,input},files);
  const sink=new Writable({
    write(chunk,encoding,callback){input.write(chunk,encoding,callback);},
    final(callback){input.end();done.then(()=>callback(),callback);},
    destroy(err,callback){input.destroy();callback(err);}
  });
  done.catch(error=>sink.destroy(error));
  return sink;
}
module.exports={...tar,extract};
