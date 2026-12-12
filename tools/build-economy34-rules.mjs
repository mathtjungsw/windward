// Generate only the shared economy protocol. Preserve other rules and pre-release saves.
import {readFileSync,writeFileSync} from 'node:fs';
import {GOODS,PORT_BY_ID} from '../dist/data.js';
const path=new URL('../firebase.database.rules.json',import.meta.url);
const json=JSON.parse(readFileSync(path,'utf8')),r=json.rules.gameV2;
const user="auth != null && auth.token.firebase.sign_in_provider == 'google.com'",admin=r.real.overallRanking['.write'];
const save=r.privateSaves.$uid;
if(!save.schemaVersion['.validate'].includes('== 23')){
 save.schemaVersion['.validate']+=' || newData.val() == 23';
 save['.write']=save['.write'].replace("newData.child('schemaVersion').val() == 22 ||","newData.child('schemaVersion').val() == 23 || (newData.child('schemaVersion').val() == 22 && (!root.child('gameV2/config/minSchema').exists() || root.child('gameV2/config/minSchema').val() <= 22) && (!data.child('schemaVersion').exists() || data.child('schemaVersion').val() <= 22)) ||");
}
const v=(key,node='newData')=>node+".child('"+key+"').val()",old=key=>v(key,'data');
const str=n=>({'.validate':"newData.isString() && newData.val().length <= "+n});
const num=(min,max,integer=true)=>({'.validate':"newData.isNumber() && newData.val() >= "+min+" && newData.val() <= "+max+(integer?' && newData.val()%1 == 0':'')});
const reject={'.validate':false};
const only=(keys,node='newData')=>node+'.hasChildren(['+keys.split(' ').map(k=>"'"+k+"'").join(',')+'])';
const g="newData.parent().parent()",base="root.child('gameV2')",p=g+".child('shared/personal').child(auth.uid)",s=g+".child('privateSaves').child(auth.uid)";
const activeKey="auth.uid == "+v('owner'),carrier="auth.uid == "+v('carrier');
const canRead=user+" && ("+old('owner')+" == auth.uid || "+old('target')+" == auth.uid || "+old('carrier')+" == auth.uid || ("+old('target')+" == '' && "+old('status')+" == 'open'))";
const initialPortIds=Object.keys(PORT_BY_ID).filter(k=>!PORT_BY_ID[k].legacy&&/^[a-z0-9-]+$/.test(k));
const has=n=>"newData.child('"+n+"').exists()";
const fixed=keys=>keys.split(' ').map(k=>v(k)+' == '+old(k)).join(' && ');
const status=(before,after)=>old('status')+" == '"+before+"' && "+v('status')+" == '"+after+"'";
const nowBefore="now < "+v('created')+" + "+v('hours')+" * 3600000";
const timedOut="(!("+nowBefore+") || "+base+".child('config/closedTradePorts').child("+v('port')+").val() == true)";
const sameTerms=fixed('owner name slot port good qty price hours partial target created');
const sameAmounts=fixed('delivered claimed refund escrow'),sameCarrier=fixed('carrier carrierName carrierSlot');
const noCarrier="!"+has('carrier')+" && !"+has('carrierSlot')+" && !"+has('carrierName');
const newOwner=v('owner')+' == auth.uid && '+v('name')+" == "+base+".child('accounts').child(auth.uid).child('name').val()";
const create="!data.exists() && "+newOwner+" && "+v('rev')+" == 1 && "+v('status')+" == 'open' && "+noCarrier+" && "+v('delivered')+" == 0 && "+v('claimed')+" == 0 && "+v('refund')+" == 0 && "+v('created')+" == now && "+v('target')+" != auth.uid && ("+v('target')+" == '' || ("+base+".child('accounts').child("+v('target')+").exists() && "+base+".child('mailBlocks').child("+v('target')+").child(auth.uid).val() != true))";
const accept=status('open','taken')+' && '+carrier+' && '+nowBefore+" && "+v('owner')+" != auth.uid && ("+v('target')+" == '' || "+v('target')+" == auth.uid) && "+has('carrierSlot')+" && "+v('carrierName')+" == "+base+".child('accounts').child(auth.uid).child('name').val() && "+sameAmounts;
const decline=status('open','declined')+" && "+v('target')+" == auth.uid && "+sameAmounts;
const release=status('taken','expired')+" && "+carrier+" && "+timedOut+" && "+sameAmounts;
const deliver=old('status')+" == 'taken' && "+carrier+" && "+nowBefore+" && "+v('status')+" == ("+v('escrow')+" == 0?'filled':'taken') && "+v('delivered')+" > "+old('delivered')+" && ("+v('partial')+" == true || "+v('delivered')+" == "+v('qty')+") && "+fixed('claimed refund');
const close=activeKey+" && "+old('escrow')+" > 0 && ("+old('status')+" == 'open' || "+old('status')+" == 'declined' || "+timedOut+") && "+v('status')+" == 'closed' && "+v('escrow')+" == 0 && "+fixed('claimed delivered');
const collect=activeKey+" && "+v('claimed')+" > "+old('claimed')+" && "+fixed('status delivered escrow refund');
const after="data.exists() && "+v('rev')+" == "+old('rev')+"+1 && "+sameTerms+" && (("+accept+") || ("+sameCarrier+" && (("+[decline,release,deliver,close,collect].join(') || (')+"))))";
const buy=g+".child('tradeSlots').child("+v('owner')+").child('buy').child(''+"+v('slot')+").val()";
const sell=g+".child('tradeSlots').child("+v('carrier')+").child('sell').child(''+"+v('carrierSlot')+").val()";
const listed="("+v('target')+" == '' ? "+g+".child('tradeOffers').child($id).exists() : "+g+".child('tradeInvites').child("+v('target')+").child($id).exists())";
const identifier="$id.matches(/^[a-zA-Z0-9_-]{12,64}$/)";
const proof=v('lastOperation/id',p)+" == "+v('lastOperation/id',s)+" && "+v('revision',s)+" == "+base+".child('privateSaves').child(auth.uid).child('revision').val()+1 && "+v('lastOperation/kind',s)+" == 'personal' && "+v('lastOperation/key',s)+" == auth.uid && "+v('lastOperation/contract',s)+" == $id && "+v('lastOperation/id',s)+" != "+base+".child('privateSaves').child(auth.uid).child('lastOperation/id').val()";
r.tradeContracts={$id:{
 '.read':canRead,
 '.write':user+' && '+identifier+' && newData.exists() && '+proof,
 '.validate':only('owner name slot port good qty price hours partial target created rev status delivered claimed escrow refund actor at')+" && "+v('actor')+" == auth.uid && "+v('at')+" == now && "+v('price')+" * "+v('qty')+" <= 1000000 && "+v('qty')+" * "+v('price')+" == "+v('escrow')+" + "+v('refund')+" + "+v('delivered')+" * "+v('price')+" && "+v('claimed')+" <= "+v('delivered')+" && (("+create+") || ("+after+")) && ("+listed+" == ("+v('status')+" == 'open')) && (("+buy+" == $id) == ("+v('escrow')+" > 0 || "+v('delivered')+" > "+v('claimed')+")) && (!"+has('carrier')+" || (("+sell+" == $id) == ("+v('status')+" == 'taken')))",
 owner:str(128),name:str(16),carrier:str(128),carrierName:str(16),slot:num(0,2),carrierSlot:num(0,2),
 port:{'.validate':"newData.isString() && newData.val().matches(/^("+initialPortIds.join('|')+")$/)"},
 good:{'.validate':"newData.isString() && newData.val().matches(/^("+Object.keys(GOODS).filter(k=>!GOODS[k].legacy&&/^[A-Za-z0-9_-]+$/.test(k)).join('|')+")$/)"},
 qty:num(1,1000),price:num(1,10000),hours:{'.validate':'newData.val() == 6 || newData.val() == 12 || newData.val() == 24 || newData.val() == 48'},
 partial:{'.validate':'newData.isBoolean()'},target:{'.validate':"newData.isString() && newData.val().matches(/^[a-zA-Z0-9_-]{0,128}$/)"},
 created:num(1,9e15),rev:num(1,10000),status:str(12),delivered:num(0,1000),claimed:num(0,1000),escrow:num(0,1e6),refund:num(0,1e6),actor:str(128),at:num(0,9e15),$other:reject
}};
const index=invite=>{
 const c=g+(invite?'.parent()':'')+".child('tradeContracts').child($id)";
 return {'.read':user+(invite?' && auth.uid == $uid':" && query.orderByChild == 'until' && query.limitToFirst != null && query.limitToFirst <= 20"),'.indexOn':'until',
 $id:{'.write':user+" && "+identifier+" && "+v('actor',c)+" == auth.uid && "+v('at',c)+" == now && "+v('target',c)+" == "+(invite?'$uid':"''")+" && (newData.exists() == ("+v('status',c)+" == 'open'))",
 '.validate':"newData.hasChild('until') && "+v('until')+" <= "+v('created',c)+" + "+v('hours',c)+" * 3600000 + 60000 && "+v('until')+" >= "+v('created',c)+" + "+v('hours',c)+" * 3600000 - 60000",until:num(1,9e15),$other:reject}};
};
r.tradeOffers=index(false);r.tradeInvites={$uid:index(true)};
const c="newData.parent().parent().parent().parent().child('tradeContracts').child(newData.exists()?newData.val():data.val())";
r.tradeSlots={$uid:{'.read':user+' && auth.uid == $uid',$role:{$slot:{
 '.write':user+" && $slot.matches(/^[012]$/) && (!data.exists() || !newData.exists()) && "+v('actor',c)+" == auth.uid && "+v('at',c)+" == now && (($role == 'buy' && "+v('owner',c)+" == $uid && $slot == ''+"+v('slot',c)+" && newData.exists() == ("+v('escrow',c)+" > 0 || "+v('delivered',c)+" > "+v('claimed',c)+")) || ($role == 'sell' && "+v('carrier',c)+" == $uid && $slot == ''+"+v('carrierSlot',c)+" && newData.exists() == ("+v('status',c)+" == 'taken')))",
 '.validate':"newData.isString() && newData.val().matches(/^[a-zA-Z0-9_-]{12,64}$/)"
}}}};
const cursor="root.child('gameV2/privateSaves').child(auth.uid)",revCheck=v('revision')+' <= '+v('revision',cursor)+" && (!data.exists() || "+v('revision')+" > "+old('revision')+")";
const sourceAt=v('updatedAt',cursor),adjusted="("+sourceAt+"+291600000)",week="("+adjusted+" / 604800000 - "+adjusted+" % 604800000 / 604800000)";
const metrics=['growth','trade','area','finds','investment','distance','goods'];
r.real.weeklyLogs={'.read':admin,$week:{
 '.read':user+" && ($week == ''+((now+291600000)/604800000 - ((now+291600000)%604800000)/604800000) || $week == ''+(((now+291600000)/604800000 - ((now+291600000)%604800000)/604800000)-1))",
 $uid:{
 '.write':user+" && auth.uid == $uid && newData.exists() && "+revCheck+" && "+v('revision')+" == "+v('revision',cursor)+" && $week == ''+"+week+" && now < ("+week+"+1)*604800000-291600000+900000",
 '.validate':only('name revision at mask '+metrics.join(' '))+" && "+v('at')+" == now && "+v('name')+" == "+base+".child('accounts').child(auth.uid).child('name').val()",
 name:str(16),revision:num(1,1e12),at:num(1,9e15),mask:num(0,255),growth:num(0,19),trade:num(-1e14,1e14),area:num(0,6e8),finds:num(0,1500),investment:num(-1e14,1e14),distance:num(0,1e5),goods:num(0,2000),achieved:{$metric:{'.validate':"$metric.matches(/^("+metrics.join('|')+")$/) && newData.isNumber() && newData.val() <= now + 60000 && newData.val() > 0"}},$other:reject
 }}};
r.real.weeklyHall={'.read':admin,$week:{'.read':user,'.write':admin+" && !data.exists() && newData.exists()"}};
r.real.weeklyAwards={$uid:{'.read':user+" && query.limitToLast != null && query.limitToLast <= 20",$week:{'.write':admin+" && !data.exists() && newData.exists()",'.read':user}}};
const flow={count:num(0,1e7),input:num(0,1e14),output:num(0,1e14),cost:num(0,1e14,false),profit:num(-1e14,1e14,false),qty:num(0,1e9),minted:num(0,1e14),sunk:num(0,1e14),transfer:num(-1e14,1e14),$other:reject};
r.operations.economyDaily={'.read':admin,$date:{
 '.write':admin+' && !newData.exists()',
 $uid:{'.write':user+" && $uid == auth.uid && $date.matches(/^20[0-9]{2}-[01][0-9]-[0-3][0-9]$/) && newData.exists() && "+revCheck,
 '.validate':only('revision at first last active opening closing')+" && "+v('at')+" == now && "+v('last')+" < now+60000 && "+v('first')+" <= "+v('last')+' && '+v('first')+' >= now - 7776000000',
 revision:num(1,1e12),at:num(1,9e15),first:num(1,9e15),last:num(1,9e15),active:num(0,86400000),
 opening:num(0,1e13,false),closing:num(0,1e13,false),startAssets:num(0,1e14,false),endAssets:num(0,1e14,false),investedMs:num(0,1e23,false),
 flows:{ $source:{'.validate':"$source.matches(/^(market|special|tax|toll|officer|freight|guild|quiz|contract|capital|transfer|other|unknown)$/)",...flow}},$other:reject
 }}};
writeFileSync(path,JSON.stringify(json,null,2)+'\n');
