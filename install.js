// Installation is optional. The website and installed app use the same
// scoped shell; no save data is sent to the service worker or the server.
const frostpostApp=(()=>{
  let prompt=null,ready=false,failed=false,update=false;
  let installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const supported=isSecureContext&&'serviceWorker' in navigator&&location.protocol!=='file:';
  function status(){
    if(!supported)return 'Offline play needs a compatible browser and HTTPS.';
    if(update)return 'Update ready. Close all Frostpost windows, then reopen.';
    if(ready)return 'Ready to play offline on this device.';
    return failed?'Download interrupted. Reopen online to retry.':'Downloading game files for offline play…';
  }
  function displayStatus(){
    const el=$('#list [data-install-status]');
    if(el)el.textContent=status();
  }
  addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();prompt=event;
    if($('#list .app-install'))menu();
  });
  addEventListener('appinstalled',()=>{installed=true;prompt=null;if($('#list .app-install'))menu()});
  if(supported){
    // Never clear an existing installation on a failed refresh or while offline.
    const watch=registration=>{
      const worker=registration.installing;
      if(!worker)return;
      worker.addEventListener('statechange',()=>{
        if(worker.state==='redundant')failed=true;
        if(worker.state==='installed'&&registration.active)update=true;
        displayStatus();
      });
    };
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(registration=>{
      update=!!registration.waiting;
      registration.addEventListener('updatefound',()=>watch(registration));
      watch(registration);displayStatus();
    }).catch(()=>{failed=true;displayStatus()});
    navigator.serviceWorker.ready.then(registration=>{
      if(registration.scope===new URL('./',location.href).href){ready=true;displayStatus()}
    });
  }
  function menu(){
    dialog('Frostpost app','<span data-install-status></span>');
    const root=inNode('div','app-install','');$('#list').append(root);
    displayStatus();
    if(installed)root.append(inNode('p','','Running as an installed app.'));
    else if(prompt){
      saveButton(root,'Install Frostpost',async()=>{
        const event=prompt;prompt=null;
        await event.prompt();await event.userChoice;
        if(root.isConnected)menu();
      },true);
    }else{
      const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
      const android=/Android/.test(navigator.userAgent);
      root.append(inNode('p','',ios?'In Safari, tap <strong>Share → Add to Home Screen</strong>. Choose Open as Web App if offered.':android?'In Chrome, open the browser menu and choose <strong>Add to Home screen → Install</strong>.':'In Chrome or Edge, use the install icon in the address bar. On macOS, Safari also offers <strong>File → Add to Dock</strong>.'));
    }
    root.append(inNode('p','','Camps are saved locally. Some browsers keep separate saves for installed apps. Export your camp in Settings → Saves before switching.'));
    saveButton(root,'‹ Settings',()=>$('#settings').click());
  }
  return {menu,status};
})();
function installControl(list){
  const button=inNode('button','art-action','<span class="action-art"><img src="frostpost-192.png" alt=""></span><span class="action-copy">Install & offline play<small data-install-status></small></span>');
  button.querySelector('small').textContent=frostpostApp.status();
  button.onclick=frostpostApp.menu;list.append(button);
}
