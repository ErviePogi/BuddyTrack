import React, { useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  ToastAndroid,
  Platform,
  Pressable,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import {
  MapView,
  Camera,
  PointAnnotation,
} from "@maplibre/maplibre-react-native";

// Firebase
import { ref, onValue } from 'firebase/database';
import { database } from '../configs/firebaseConfig';


const LATITUDE = 14.5547792;
const LONGITUDE = 121.0245059;

export default function Home() {
  const [isOnline, setIsOnline] = useState(true);

  const [data, setData] = useState(null);

  // camera ref so we can move/zoom programmatically
  const cameraRef = useRef(null);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);

      if (!online && Platform.OS === "android") {
        ToastAndroid.show(
          "Internet connection is required to load the map.",
          ToastAndroid.LONG
        );
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!database) return;

    const dbRef = ref(database, '/');

    const unsubscribe = onValue(dbRef, snapshot => {
      if (snapshot.exists()) {
        setData(snapshot.val());
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!data?.latitude || !data?.longitude) return;

    cameraRef.current?.setCamera({
      centerCoordinate: [data.longitude, data.latitude],
      zoomLevel: 16,
      animationDuration: 700,
    });
  }, [data]);

  const focusMarker = () => {
    if (!data) return;
    
    cameraRef.current?.setCamera({
      centerCoordinate: [data["longitude"], data["latitude"]], // [LONGITUDE, LATITUDE],
      zoomLevel: 16,          // adjust zoom as you like
      animationDuration: 700, // ms
    });
  };

  if (!isOnline) {
    return (
      <View style={styles.offlineContainer}>
        <Text style={styles.offlineTitle}>No Internet Connection</Text>
        <Text style={styles.offlineText}>
          Internet connection is required to load the map.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        logoEnabled={false}
        mapStyle="https://tiles.openfreemap.org/styles/liberty"
      >
        <Camera
          ref={cameraRef}
          zoomLevel={1}
          centerCoordinate={[LONGITUDE, LATITUDE]}
        />
        {data?.latitude && data?.longitude && (
          <PointAnnotation
            id="marker"
            coordinate={[data.longitude, data.latitude]}
          />
        )}
        {/* <PointAnnotation id="marker" coordinate={[LONGITUDE, LATITUDE]} /> */}
      </MapView>

      {/* Bottom-left focus button */}
      <Pressable style={styles.focusBtn} onPress={focusMarker}>
        <Text style={styles.focusBtnText}>𖦏</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },

  focusBtn: {
    position: "absolute",
    right: 16,
    bottom: 80,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#222",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6, // Android shadow
  },
  focusBtnText: {
    color: "#fff",
    fontSize: 35,
    fontWeight: "700",
  },

  offlineContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  offlineTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  offlineText: { fontSize: 14, textAlign: "center" },
});
