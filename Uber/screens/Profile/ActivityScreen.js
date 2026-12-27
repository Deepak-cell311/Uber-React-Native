import React, {useCallback,useState} from 'react';
import {SafeAreaView, ScrollView, StyleSheet, Text, View, Pressable} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useAuth} from '../../AuthContext/AuthContext';
import {rideApi} from '../../services/demoRideApi';

export default function ActivityScreen({navigation}) {
  const {authUser} = useAuth();
  const [rides,setRides] = useState([]);
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const [refresh,setRefresh] = useState(0);
  useFocusEffect(useCallback(()=>{
    let active=true;
    setRides([]);setError('');setLoading(true);
    rideApi(authUser?.token).then(data=>{if(active)setRides(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[authUser?.token,refresh]));
  return <SafeAreaView style={styles.container}>
    <Text style={styles.header}>Demo ride activity</Text>
    <Pressable onPress={()=>setRefresh(n=>n+1)}><Text style={styles.text}>Refresh</Text></Pressable>
    {loading ? <Text style={styles.text}>Loading…</Text> : error ? <Text accessibilityRole="alert" style={styles.text}>{error}</Text> : rides.length===0 ? <Text style={styles.text}>No demo rides yet.</Text> : <ScrollView>{rides.map(ride=><Pressable key={ride.id} style={styles.card} onPress={()=>navigation.navigate('Home',{screen:'DemoRide',params:{rideId:ride.id}})}>
      <Text style={styles.text}>{ride.pickup} → {ride.dropoff}</Text>
      <Text style={styles.text}>{ride.status.replace('_',' ')} · ₹{(ride.farePaise/100).toFixed(2)} estimated</Text>
      <Text style={styles.text}>{new Date(ride.createdAt).toLocaleString()}</Text>
    </Pressable>)}</ScrollView>}
  </SafeAreaView>;
}
const styles=StyleSheet.create({container:{flex:1,backgroundColor:'#111',padding:20,paddingTop:60},header:{color:'#fff',fontSize:28,marginBottom:12},text:{color:'#eee',paddingVertical:5},card:{backgroundColor:'#262626',padding:12,borderRadius:8,marginVertical:6}});
