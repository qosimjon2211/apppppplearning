import React,{useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {questions,topics} from "./data/questions";

function Reveal({children,delay=0,className=""}){
 const ref=useRef(),[on,setOn]=useState(false);
 useEffect(()=>{const o=new IntersectionObserver(([e])=>{if(e.isIntersecting){setOn(true);o.disconnect()}},{threshold:.2});o.observe(ref.current);return()=>o.disconnect()},[]);
 return <div ref={ref} style={{transitionDelay:delay+"ms"}} className={`reveal ${on?"on":""} ${className}`}>{typeof children==="function"?children(on):children}</div>;
}
function Count({to,on}){
 const [n,setN]=useState(0);
 useEffect(()=>{if(!on)return;let id,start;const step=t=>{start??=t;const p=Math.min((t-start)/900,1);setN(Math.round(to*p));if(p<1)id=requestAnimationFrame(step)};id=requestAnimationFrame(step);return()=>cancelAnimationFrame(id)},[on,to]);
 return n;
}
export default function Landing(){
 const root=useRef();
 useEffect(()=>{const f=()=>root.current.style.setProperty("--s",Math.min(scrollY/innerHeight,2));f();addEventListener("scroll",f,{passive:true});return()=>removeEventListener("scroll",f)},[]);
 return <div ref={root} className="landing">
  <section className="relative flex min-h-[90vh] flex-col items-center justify-center text-center px-4 overflow-hidden">
   {Array.from({length:24},(_,i)=><i key={i} className="dot" style={{left:(i*37)%100+"%",top:(i*53)%100+"%",animationDelay:-i*.4+"s"}}/>)}
   <div className="scene" aria-hidden="true"><div className="orb"/>{[0,60,120].map(a=><div key={a} className="ring" style={{"--a":a+"deg"}}/>)}</div>
   <div className="card3d left-[4%] top-[14%]" aria-hidden="true">useState?</div><div className="card3d right-[4%] bottom-[18%]" aria-hidden="true">+8 proficiency</div>
   <h1 className="hero">LEARN SMARTER.<br/>THINK FASTER.</h1>
   <p className="relative my-5 max-w-md text-slate-300">Quizzes that change topic and difficulty based on how you answer.</p>
   <div className="relative flex flex-wrap justify-center gap-3"><Link className="btn" to="/quiz">Start Learning</Link><button className="rounded-lg border border-white/20 px-4 py-2" onClick={()=>document.getElementById("explore").scrollIntoView()}>Explore Platform</button></div>
  </section>
  <section id="explore" className="mx-auto max-w-4xl px-4 py-24">
   <Reveal><h2 className="text-4xl font-black">Every answer moves the next quiz.</h2></Reveal>
   <div className="mt-8 grid gap-4 md:grid-cols-3">{[["Answer","Take a short quiz, one question at a time."],["Adapt","Your topic proficiency rises or falls by clear rules."],["Focus","Adaptive mode picks your weakest topic next."]].map(([h,p],i)=><Reveal key={h} delay={i*150}><div className="panel h-full"><h3 className="text-xl font-bold">{h}</h3><p className="text-slate-300">{p}</p></div></Reveal>)}</div>
   <Reveal className="mt-16">{on=><div className="grid grid-cols-3 text-center">{[[questions.length,"questions"],[topics.length,"topics"],[3,"levels"]].map(([n,l])=><div key={l}><p className="text-5xl font-black"><Count to={n} on={on}/></p><p className="text-slate-400">{l}</p></div>)}</div>}</Reveal>
   <Reveal className="mt-16 text-center flex flex-wrap justify-center gap-3"><Link className="btn" to="/dashboard">Open dashboard</Link><Link className="rounded-lg border border-white/20 px-4 py-2" to="/admin">Admin Panel</Link></Reveal>
  </section></div>;
}
