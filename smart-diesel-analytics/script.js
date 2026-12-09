(function(){
  var KEY="smart-diesel-entries", entries=[], armedClear=false;
  try{var s=localStorage.getItem(KEY); if(s) entries=JSON.parse(s)||[];}catch(e){entries=[];}
  var $=function(id){return document.getElementById(id)};
  $("date").valueAsDate=new Date();

  function save(){try{localStorage.setItem(KEY,JSON.stringify(entries));}catch(e){}}
  function fmt(n,d){return Number(n).toLocaleString("en-IN",{minimumFractionDigits:d||0,maximumFractionDigits:d||0});}

  // Core analytics: sort by odometer, compute km/L from distance since previous fill
  function analyse(){
    var list=entries.slice().sort(function(a,b){return a.odo-b.odo;});
    list.forEach(function(e,i){
      e.cost=e.litres*e.price; e.dist=null; e.kmpl=null; e.cpk=null;
      if(i>0){
        e.dist=e.odo-list[i-1].odo;
        if(e.dist>0){e.kmpl=e.dist/e.litres; e.cpk=e.cost/e.dist;}
      }
    });
    var valid=list.filter(function(e){return e.kmpl;});
    var avg=valid.length?valid.reduce(function(s,e){return s+e.kmpl;},0)/valid.length:null;
    list.forEach(function(e){e.flag=!!(avg&&e.kmpl&&valid.length>=3&&e.kmpl<avg*0.8);});
    return {list:list,valid:valid,avg:avg};
  }

  function render(){
    var a=analyse(), L=a.list;
    var litres=L.reduce(function(s,e){return s+e.litres;},0);
    var cost=L.reduce(function(s,e){return s+e.cost;},0);
    var dist=L.length>1?L[L.length-1].odo-L[0].odo:0;
    var flags=L.filter(function(e){return e.flag;}).length;
    // Overall km/L uses litres burnt after the first fill
    var burnt=L.slice(1).reduce(function(s,e){return s+e.litres;},0);
    var overall=burnt>0&&dist>0?dist/burnt:null;
    var costKm=L.length>1&&dist>0?L.slice(1).reduce(function(s,e){return s+e.cost;},0)/dist:null;
    $("kpis").innerHTML=
      k("Average mileage",overall?fmt(overall,1)+" km/L":"–",true)+
      k("Total spent","₹"+fmt(cost))+
      k("Diesel used",fmt(litres,1)+" L")+
      k("Cost per km",costKm?"₹"+fmt(costKm,2):"–")+
      k("Fills flagged",String(flags));
    chart(a); table(L);
  }
  function k(label,val,main){return '<div class="kpi'+(main?' main':'')+'"><b>'+val+'</b><span>'+label+'</span></div>';}

  function chart(a){
    var v=a.valid, box=$("chart");
    if(v.length<2){box.innerHTML='<div class="empty">Add at least three fill-ups to see the trend.</div>';return;}
    var W=640,H=220,p={l:40,r:12,t:12,b:28};
    var max=Math.max.apply(null,v.map(function(e){return e.kmpl;}))*1.1, min=0;
    var x=function(i){return p.l+(W-p.l-p.r)*i/(v.length-1);};
    var y=function(val){return H-p.b-(H-p.t-p.b)*(val-min)/(max-min);};
    var pts=v.map(function(e,i){return x(i)+","+y(e.kmpl);}).join(" ");
    var s='<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="Mileage per fill-up">';
    for(var g=0;g<=4;g++){var gv=max*g/4;s+='<line x1="'+p.l+'" x2="'+(W-p.r)+'" y1="'+y(gv)+'" y2="'+y(gv)+'" stroke="var(--line)"/><text x="'+(p.l-6)+'" y="'+(y(gv)+4)+'" text-anchor="end">'+gv.toFixed(1)+'</text>';}
    s+='<line x1="'+p.l+'" x2="'+(W-p.r)+'" y1="'+y(a.avg)+'" y2="'+y(a.avg)+'" stroke="var(--amber)" stroke-dasharray="5 4"/>';
    s+='<text x="'+(W-p.r)+'" y="'+(y(a.avg)-5)+'" text-anchor="end">average '+a.avg.toFixed(1)+'</text>';
    s+='<polyline points="'+pts+'" fill="none" stroke="var(--steel)" stroke-width="2.5"/>';
    v.forEach(function(e,i){
      s+='<circle cx="'+x(i)+'" cy="'+y(e.kmpl)+'" r="5" fill="'+(e.flag?'var(--bad)':'var(--steel)')+'"><title>'+e.date+': '+e.kmpl.toFixed(1)+' km/L</title></circle>';
      if(v.length<=12||i%Math.ceil(v.length/8)===0) s+='<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+e.date.slice(5)+'</text>';
    });
    box.innerHTML=s+'</svg>';
  }

  function table(L){
    if(!L.length){$("log").innerHTML='<div class="empty">No fill-ups yet. Add one above, or load sample data.</div>';return;}
    var h='<table><thead><tr><th>Date</th><th>Odometer</th><th>Litres</th><th>₹/L</th><th>Cost</th><th>Distance</th><th>km/L</th><th>₹/km</th><th></th></tr></thead><tbody>';
    L.slice().reverse().forEach(function(e){
      h+='<tr'+(e.flag?' class="flag"':'')+'><td>'+e.date+'</td><td>'+fmt(e.odo)+'</td><td>'+fmt(e.litres,1)+'</td><td>'+fmt(e.price,2)+'</td><td>₹'+fmt(e.cost)+'</td><td>'+(e.dist!=null?fmt(e.dist)+' km':'–')+'</td><td>'+(e.kmpl?fmt(e.kmpl,1)+(e.flag?' <span class="tag">low</span>':''):'–')+'</td><td>'+(e.cpk?fmt(e.cpk,2):'–')+'</td><td><button data-id="'+e.id+'" aria-label="Delete fill-up">Delete</button></td></tr>';
    });
    $("log").innerHTML=h+'</tbody></table>';
  }

  $("f").addEventListener("submit",function(ev){
    ev.preventDefault();
    var e={id:Date.now()+Math.random().toString(36).slice(2,6),date:$("date").value,litres:+$("litres").value,price:+$("price").value,odo:+$("odo").value};
    var dup=entries.some(function(x){return x.odo===e.odo;});
    if(dup){$("err").textContent="A fill-up with this odometer reading already exists. Check the reading and try again.";return;}
    $("err").textContent="";
    entries.push(e); save(); render();
    $("litres").value="";$("odo").value="";$("litres").focus();
  });
  $("log").addEventListener("click",function(ev){
    var id=ev.target.getAttribute&&ev.target.getAttribute("data-id");
    if(id){entries=entries.filter(function(e){return e.id!==id;});save();render();}
  });
  $("demo").addEventListener("click",function(){
    var base=new Date(); base.setDate(base.getDate()-70);
    var odo=42000, kmpl=[0,5.4,5.6,5.5,5.8,3.9,5.5,5.7], out=[];
    kmpl.forEach(function(m,i){
      var litres=i===0?60:55+Math.round(Math.random()*8), d=new Date(base); d.setDate(d.getDate()+i*10);
      if(i>0) odo+=Math.round(litres*m);
      out.push({id:"demo"+i,date:d.toISOString().slice(0,10),litres:litres,price:+(89+Math.random()*3).toFixed(2),odo:odo});
    });
    entries=out; save(); render();
  });
  $("clear").addEventListener("click",function(){
    var b=$("clear");
    if(!armedClear){armedClear=true;b.textContent="Click again to confirm";setTimeout(function(){armedClear=false;b.textContent="Clear all";},3000);return;}
    armedClear=false;b.textContent="Clear all";entries=[];save();render();
  });
  $("csv").addEventListener("click",function(){
    var rows=["date,odometer_km,litres,price_per_litre"].concat(analyse().list.map(function(e){return [e.date,e.odo,e.litres,e.price].join(",");}));
    var t=rows.join("\n");
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){$("csv").textContent="Copied";},function(){$("csv").textContent="Copy not available";});
    setTimeout(function(){$("csv").textContent="Copy as CSV";},2000);
  });
  render();
})();
