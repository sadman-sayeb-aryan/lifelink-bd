// Every map opens flat; the 3D button tilts it and raises the buildings.
if(window.maplibregl){const Base=maplibregl.Map;
maplibregl.Map=class extends Base{constructor(o){super({...o,pitch:0,bearing:0,maxPitch:0,dragRotate:false,touchPitch:false});
 this.addControl(new View3D(),"top-right");
 this.touchZoomRotate.disableRotation();this.keyboard.disableRotation();
 this.on("load",()=>{for(const l of this.getStyle().layers){
  if(l.type==="fill-extrusion"){this.setLayoutProperty(l.id,"visibility",this.is3d?"visible":"none");
   this.setPaintProperty(l.id,"fill-extrusion-color",["interpolate",["linear"],["coalesce",["get","render_height"],5],0,"#e9dfd3",20,"#d9c3b0",60,"#b9929a"]);this.setPaintProperty(l.id,"fill-extrusion-opacity",.9)}
  // MapLibre cannot shape Bangla script, so show English/Latin names, with a stronger halo
  else if(l.type==="symbol"&&JSON.stringify(l.layout?.["text-field"]??"").includes("name")){
   this.setLayoutProperty(l.id,"text-field",["coalesce",["get","name:en"],["get","name_en"],["get","name:latin"],["get","name"]]);
   this.setPaintProperty(l.id,"text-halo-color","#fff");this.setPaintProperty(l.id,"text-halo-width",1.8)}}
  // hospitals, clinics and pharmacies stand out with their names
  const src=Object.keys(this.getStyle().sources).find(n=>this.getStyle().sources[n].type==="vector");
  this.addLayer({id:"care-names",type:"symbol",source:src,"source-layer":"poi",minzoom:14,filter:["match",["get","class"],["hospital","pharmacy","doctors","clinic"],true,false],
   layout:{"text-field":["coalesce",["get","name:latin"],["get","name"]],"text-font":["Noto Sans Bold"],"text-size":12,"text-offset":[0,1.3],"text-anchor":"top"},paint:{"text-color":"#A3112A","text-halo-color":"#fff","text-halo-width":2}})})}}
function mapBtn(label,title){const b=Object.assign(document.createElement("button"),{type:"button",textContent:label,title});b.setAttribute("aria-label",title);
 const box=document.createElement("div");box.className="maplibregl-ctrl maplibregl-ctrl-group";box.append(b);return[box,b]}
class View3D{onAdd(map){const[box,b]=mapBtn("3D","3D view");this.box=box;
 b.onclick=()=>{const on=map.is3d=!map.is3d;b.textContent=on?"2D":"3D";b.title=on?"Flat view":"3D view";b.setAttribute("aria-label",b.title);
  for(const l of map.getStyle()?.layers||[])if(l.type==="fill-extrusion")map.setLayoutProperty(l.id,"visibility",on?"visible":"none");
  if(on){map.setMaxPitch(65);map.dragRotate.enable();map.touchPitch.enable();map.touchZoomRotate.enableRotation();map.easeTo({pitch:55,bearing:-20,zoom:Math.max(map.getZoom(),15.5)})}
  else{map.dragRotate.disable();map.touchPitch.disable();map.touchZoomRotate.disableRotation();map.jumpTo({pitch:0,bearing:0});map.setMaxPitch(0)}};
 return box}
 onRemove(){this.box.remove()}}
// Our own full screen: the map moves to <body>, so animated parents cannot push it off screen.
maplibregl.FullscreenControl=class{
 onAdd(map){const[box,b]=mapBtn("⛶","Full screen");let spot,y;this.box=box;
  const set=full=>{const el=map.getContainer();if(full===!!spot)return;
   if(full){y=scrollY;spot=document.createComment("map");el.before(spot);document.body.append(el)}
   el.classList.toggle("ll-full",full);document.documentElement.classList.toggle("ll-lock",full);
   if(!full){spot.replaceWith(el);spot=null;scrollTo({top:y,behavior:"instant"})}
   b.textContent=full?"✕":"⛶";b.title=full?"Close full screen":"Full screen";b.setAttribute("aria-label",b.title);map.resize()};
  addEventListener("popstate",()=>set(false)); // phone Back button closes the map
  b.onclick=()=>{if(spot)history.back();else{history.pushState({map:1},"");set(true)}};
  return box}
 onRemove(){this.box.remove()}};
document.head.append(Object.assign(document.createElement("style"),{textContent:`.ll-full{position:fixed!important;inset:0!important;width:100%!important;height:100vh!important;height:100dvh!important;margin:0!important;border-radius:0!important;z-index:99999!important}
.ll-lock,.ll-lock body{overflow:hidden!important}.ll-lock #msg{z-index:100000}.ll-full .maplibregl-ctrl-top-right{top:env(safe-area-inset-top,0px)}.ll-full .maplibregl-ctrl-bottom-left,.ll-full .maplibregl-ctrl-bottom-right{bottom:env(safe-area-inset-bottom,0px)}`}))}
