// Sonidos sintetizados localmente, sin archivos externos.
class MechanicalAudio {
 constructor(){this.volume=.65;this.last={};}
 unlock(){this.ctx??=new AudioContext();this.ctx.resume();}
 play(type,strength=1){const c=this.ctx;if(!c||!this.volume)return;const t=c.currentTime;if(t-(this.last[type]??-1)<.035)return;this.last[type]=t;const specs={coil:[95,.12],actuate:[250,.06],eject:[620,.13],bell:[2400,.35],metal:[1700,.075],wood:[180,.045],rubber:[390,.085],spring:[340,.19],capture:[110,.16],drain:[85,.12],reset:[220,.22],roll:[70,.035]};const [f,d]=specs[type]||specs.metal;const o=c.createOscillator(),g=c.createGain();o.type=type==='metal'?'triangle':'sine';o.frequency.setValueAtTime(f*(.9+Math.random()*.2),t);o.frequency.exponentialRampToValueAtTime(f*.45,t+d);g.gain.setValueAtTime(Math.max(.001,this.volume*.22*strength),t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d);}
}
