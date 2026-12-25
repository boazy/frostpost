// Load exactly the same simulation scripts as the game. A JSON round trip
// preserves the world's compact resource slots and domain toJSON methods.
self.onmessage=({data})=>{
  importScripts(...data.scripts);
  const camp=populate(JSON.parse(data.snapshot));
  const report=offlineProgress(camp,data.seconds,done=>self.postMessage({done}));
  self.postMessage({snapshot:JSON.stringify(camp),report});
};
