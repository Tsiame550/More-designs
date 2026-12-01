/* MORE Flow connection planner: shared by drag and inspector workflows. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.MoreFlowConnections=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  /**
   * Return new edges, leaving the original graph untouched on validation error.
   * Each normal node has one next step; conditions have one per branch.
   * A destination has at most one input. The trigger has none.
   */
  function connect(flow,from,to,branch,engine){
    const source=flow?.nodes?.find(n=>n.id===from);
    const target=flow?.nodes?.find(n=>n.id===to);
    if(!source||!target)throw Error('Choose two existing nodes');
    if(from===to)throw Error('A node cannot connect to itself');
    if(target.type==='trigger')throw Error('The trigger cannot have an incoming connection');
    if(source.type==='condition'&&!['true','false'].includes(branch))
      throw Error('Choose the True or False output');
    if(source.type!=='condition'&&branch!==undefined)
      throw Error('Only condition nodes have branches');
    const matching=edge=>edge.from===from&&
      (source.type==='condition'?edge.branch===branch:true);
    const removed=flow.edges.filter(matching);
    // A no-op must not look like a changed connection.
    if(removed.length===1&&removed[0].to===to)return flow.edges.slice();
    const incoming=flow.edges.find(e=>e.to===to&&!matching(e));
    if(incoming)throw Error('Destination already has an incoming connection');
    const edge={from,to};
    if(source.type==='condition')edge.branch=branch;
    const edges=flow.edges.filter(e=>!matching(e)).concat(edge);
    engine.validate({...flow,edges},{allowDisconnected:true});
    return edges;
  }
  return {connect};
});
