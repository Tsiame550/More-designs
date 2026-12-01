'use strict';
const db=require('./db');
const REMOVED_MESSAGE='Website publishing is no longer available for frontend designs. Use design preview or export your code.';
/** Legacy Formbuilder hosting is separate from the frontend design editor. */
async function assertHostedToolFile(userId,fileId,store=db){
  if(!fileId)throw Object.assign(new Error(REMOVED_MESSAGE),{status:410});
  const file=await store.get('SELECT id,kind FROM files WHERE id=? AND owner_id=?',[fileId,userId]);
  if(!file)throw Object.assign(new Error('Project not found.'),{status:404});
  if(file.kind!=='formbuilder')throw Object.assign(new Error(REMOVED_MESSAGE),{status:410});
}
module.exports={assertHostedToolFile,REMOVED_MESSAGE};
