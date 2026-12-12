// Mutate the parsed realtime-database rules document before writing it.
export function addVoyage34Rules(doc){
 const real=doc.rules?.gameV2?.real??doc.gameV2?.real??doc.real??doc;
 const auth="auth != null && auth.token.firebase.sign_in_provider == 'google.com'";
 const shortText={'.validate':"newData.isString() && newData.val().length <= 80 && !newData.val().matches(/.*[<>].*/)"};
 const token={'.validate':"newData.isString() && newData.val().matches(/^[a-zA-Z0-9_-]{1,96}$/)"};
 const count={'.validate':"newData.isNumber() && newData.val()%1 == 0 && newData.val() >= 0 && newData.val() < 10000"};
 real.museum34={$uid:{
  '.read':auth+" && (auth.uid == $uid || data.child('visible').val() == true)",
  '.write':auth+" && auth.uid == $uid && newData.exists() && (!data.exists() || newData.child('revision').val() >= data.child('revision').val()) && newData.child('revision').val() == root.child('gameV2/privateSaves').child($uid).child('revision').val()",
  '.validate':"newData.hasChildren(['visible','revision','updatedAt'])",
  revision:{'.validate':"newData.isNumber() && newData.val() >= 1 && newData.val()%1 == 0"},
  updatedAt:{'.validate':'newData.val() == now'},visible:{'.validate':'newData.isBoolean()'},
  bio:shortText,count,first:{'.validate':"newData.isString() && newData.val().matches(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/)"},
  rare:token,flag:token,title:token,ship:token,
  pieces:{$slot:{'.validate':"$slot.matches(/^[0-5]$/) && newData.isString() && newData.val().matches(/^(find|mate|item|ship|theme|chart|hall)-[A-Za-z0-9_-]{1,96}$/)"}},
  '$other':{'.validate':false}
 }};
 real.museumLikes34={$owner:{$uid:{
  '.read':auth+" && $uid == auth.uid && root.child('gameV2').child('real').child('museum34').child($owner).child('visible').val() == true",
  '.write':auth+" && $uid == auth.uid && $owner != auth.uid && root.child('gameV2').child('real').child('museum34').child($owner).child('visible').val() == true",
  '.validate':'newData.val() == true'
 }}};
 return doc;
}
export default addVoyage34Rules;
