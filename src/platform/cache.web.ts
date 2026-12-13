export async function registerWorker(){
 if(!__DEV__&&'serviceWorker' in navigator){
 await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'})
 }
}
