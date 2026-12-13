export function isStandalone(){
 return window.matchMedia('(display-mode: standalone)').matches || !!(navigator as Navigator & {standalone?:boolean}).standalone
}
export function device(){
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'apple'
 if(/Android/.test(navigator.userAgent))return 'android'
 return 'desktop'
}
