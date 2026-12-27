import React, {useState, useRef, useEffect} from 'react';
import {SafeAreaView, ScrollView, Text, View, Pressable, StyleSheet} from 'react-native';
import {useAuth} from '../../AuthContext/AuthContext';
import {rideApi} from '../../services/demoRideApi';

const places = ['Demo Station', 'Demo Park', 'Demo Museum', 'Demo Market'];
const money = ride => '₹' + (ride.farePaise / 100).toFixed(2);
export default function DemoRideScreen({navigation,route}) {
  const {authUser} = useAuth();
  const [pickup,setPickup] = useState(places[0]);
  const [dropoff,setDropoff] = useState(places[1]);
  const [quote,setQuote] = useState(null);
  const [ride,setRide] = useState(null);
  const [busy,setBusy] = useState(false);
  const lock = useRef(false);
  const [error,setError] = useState('');
  async function run(action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);setError('');
    try { await action(); } catch(e) { setError(e.message || 'Could not contact server'); }
    finally { lock.current = false;setBusy(false); }
  }
  useEffect(()=>{
    const id=route.params?.rideId;
    if (!id) return;
    let active=true;setBusy(true);setError("");setRide(null);
    rideApi(authUser?.token,"/"+id).then(r=>{if(active)setRide(r);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[route.params?.rideId,authUser?.token]);
  const button = (label, action) => <Pressable disabled={busy} style={[styles.button,busy&&{opacity:0.5}]} onPress={action}><Text style={styles.buttonText}>{label}</Text></Pressable>;
  function choose(label, selected, setter) {
    return <View><Text style={styles.label}>{label}</Text><View style={styles.row}>{places.map(place=><Pressable disabled={busy} key={place} style={[styles.choice,selected===place&&styles.selected]} onPress={()=>{setter(place);setQuote(null);}}><Text style={styles.label}>{place}</Text></Pressable>)}</View></View>;
  }
  const transition = to => run(async()=>setRide(await rideApi(authUser?.token,'/'+ride.id+'/status','PATCH',{from:ride.status,to})));
  return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={{padding:24}}>
    {button('Back to home',()=>navigation.goBack())}
    <Text style={styles.title}>Fictional demo ride</Text>
    <Text style={styles.label}>Simulation only. No driver dispatch, tracking, payment or real addresses.</Text>
    {!ride ? <>
      {choose('Pickup',pickup,setPickup)}
      {choose('Dropoff',dropoff,setDropoff)}
      {button('Get local estimate',()=>run(async()=>setQuote(await rideApi(authUser?.token,'/quote','POST',{pickup,dropoff}))))}
      {quote && <><Text style={styles.label}>{quote.distanceKm} km · {quote.etaMinutes} min · {money(quote)} (estimated)</Text>
      {button('Confirm demo ride',()=>run(async()=>{setRide(await rideApi(authUser?.token,'','POST',{pickup,dropoff}));setQuote(null);}))}</>}
    </> : <>
      <Text style={styles.title}>{ride.status.replace('_',' ')}</Text>
      <Text style={styles.label}>{ride.pickup} → {ride.dropoff} · {money(ride)}</Text>
      {ride.status==='requested' && <>{button('Simulate start',()=>transition('in_progress'))}{button('Cancel demo ride',()=>transition('cancelled'))}</>}
      {ride.status==='in_progress' && button('Simulate completion',()=>transition('completed'))}
      {button('Refresh status',()=>run(async()=>setRide(await rideApi(authUser?.token,'/'+ride.id))))}
      {['completed','cancelled'].includes(ride.status)&&button('New demo ride',()=>{setRide(null);navigation.setParams({rideId:undefined});})}
      {button('Open activity',()=>navigation.getParent()?.navigate('Activity'))}
    </>}
    {error!==''&&<Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </ScrollView></SafeAreaView>;
}
const styles=StyleSheet.create({container:{flex:1,backgroundColor:'#111'},title:{fontSize:24,color:'#fff',fontWeight:'700',marginVertical:12},label:{color:'#eee',marginVertical:8},button:{backgroundColor:'#ccebdc',padding:14,marginVertical:8,borderRadius:8},buttonText:{color:'#111',fontWeight:'700',textAlign:'center'},row:{flexDirection:'row',flexWrap:'wrap'},choice:{padding:8,margin:3,borderColor:'#777',borderWidth:1,borderRadius:6},selected:{borderColor:'#9de4b3',backgroundColor:'#294c38'},error:{color:'#ffbbbb',marginTop:10}});
