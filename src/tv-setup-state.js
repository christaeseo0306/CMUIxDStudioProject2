const SETUP_SCREENS=new Set(['demo-home','home','intro','camera','detected','cutout','draw','drawn','reveal','name','name-filled']);
// The hero belongs to the iPad until its confirmed swipe finishes.
export function keepTVSetupWaiting({screen='',phase='setup'}={}){
  return SETUP_SCREENS.has(screen)||screen.startsWith('onboarding-')||screen==='send'&&phase!=='arrived';
}
