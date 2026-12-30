// Flat 2D view for every map (file name kept so existing script tags still work).
if(window.maplibregl){const Base=maplibregl.Map;
maplibregl.Map=class extends Base{constructor(o){super({...o,pitch:0,bearing:0,maxPitch:0,dragRotate:false,pitchWithRotate:false,touchPitch:false});
 this.touchZoomRotate.disableRotation();this.keyboard.disableRotation();
 this.on("load",()=>{for(const l of this.getStyle().layers){
  if(l.type==="fill-extrusion")this.setLayoutProperty(l.id,"visibility","none");
  // MapLibre cannot shape Bangla script, so show English/Latin names, with a stronger halo
  else if(l.type==="symbol"&&JSON.stringify(l.layout?.["text-field"]??"").includes("name")){
   this.setLayoutProperty(l.id,"text-field",["coalesce",["get","name:en"],["get","name_en"],["get","name:latin"],["get","name"]]);
   this.setPaintProperty(l.id,"text-halo-color","#fff");this.setPaintProperty(l.id,"text-halo-width",1.8)}}})}}}
