// 3D view for every map; load after maplibre, before the other scripts
if(window.maplibregl){const Base=maplibregl.Map;
maplibregl.Map=class extends Base{constructor(o){super({...o,pitch:55,bearing:-17,maxPitch:70,dragRotate:true,pitchWithRotate:true});
 this.on("load",()=>{this.touchZoomRotate.enableRotation();
  // MapLibre cannot shape Bangla script, so show English/Latin names, with a stronger halo
  this.getStyle().layers.filter(l=>l.type==="symbol"&&JSON.stringify(l.layout?.["text-field"]??"").includes("name")).forEach(l=>{
   this.setLayoutProperty(l.id,"text-field",["coalesce",["get","name:en"],["get","name_en"],["get","name:latin"],["get","name"]]);
   this.setPaintProperty(l.id,"text-halo-color","#fff");this.setPaintProperty(l.id,"text-halo-width",1.8)});
  const color=["interpolate",["linear"],["coalesce",["get","render_height"],6],0,"#ffd9a8",10,"#ffb4a2",25,"#c9b6ff",60,"#8ecbff",120,"#6fe0c4"];
  let ids=this.getStyle().layers.filter(l=>l.type==="fill-extrusion").map(l=>l.id);
  const src=Object.entries(this.getStyle().sources).find(([,s])=>s.type==="vector")?.[0];
  if(!ids.length&&src){this.addLayer({id:"b3d",source:src,"source-layer":"building",type:"fill-extrusion",minzoom:14,paint:{}});ids=["b3d"]}
  ids.forEach(id=>{this.setLayerZoomRange(id,13,24);this.setPaintProperty(id,"fill-extrusion-color",color);this.setPaintProperty(id,"fill-extrusion-height",["coalesce",["get","render_height"],6]);this.setPaintProperty(id,"fill-extrusion-opacity",.92)})});
 const map=this;this.addControl({onAdd(){const d=document.createElement("div");d.className="maplibregl-ctrl maplibregl-ctrl-group";const b=document.createElement("button");b.type="button";b.textContent="2D";
   b.onclick=()=>{const flat=map.getPitch()>5;map.easeTo({pitch:flat?0:55,bearing:flat?0:-17});b.textContent=flat?"3D":"2D"};d.append(b);return d},onRemove(){}},"top-left")}}}
