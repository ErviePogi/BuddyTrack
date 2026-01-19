import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  StyleSheet,
  View,
  Text,
  ToastAndroid,
  Platform,
  Pressable,
  PermissionsAndroid,
  Image
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import {
  MapView,
  Camera,
  PointAnnotation,
  ShapeSource,
  LineLayer,
} from "@maplibre/maplibre-react-native";
import Geolocation from "react-native-geolocation-service";

// Firebase
import { ref, onValue } from "firebase/database";
import { database } from "../configs/firebaseConfig";

export default function Home() {
  const cameraRef = useRef(null);

  const [isOnline, setIsOnline] = useState(true);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [data, setData] = useState(null);

  /* ---------------- Network ---------------- */
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online =
        state.isConnected && state.isInternetReachable !== false;
      setIsOnline(Boolean(online));

      if (!online && Platform.OS === "android") {
        ToastAndroid.show(
          "Internet connection is required to load the map.",
          ToastAndroid.LONG
        );
      }
    });

    return unsub;
  }, []);

  /* ---------------- Firebase ---------------- */
  useEffect(() => {
    const dbRef = ref(database, "gps_data/tracker_01");

    const unsubscribe = onValue(dbRef, (snapshot) => {
      if (snapshot.exists()) {
        setData(snapshot.val());
      }
    });

    return unsubscribe;
  }, []);

  /* ---------------- Permission ---------------- */
  useEffect(() => {
    const requestPermission = async () => {
      if (Platform.OS !== "android") {
        setHasLocationPermission(true);
        return;
      }

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );

      console.log("LOCATION PERMISSION:", granted);
      setHasLocationPermission(
        granted === PermissionsAndroid.RESULTS.GRANTED
      );
    };

    requestPermission();
  }, []);

  /* ---------------- User Location (SAFE) ---------------- */
  // useEffect(() => {
  //   if (!hasLocationPermission) return;

  //   const watchId = Geolocation.watchPosition(
  //     (pos) => {
  //       const coords = [
  //         pos.coords.longitude,
  //         pos.coords.latitude,
  //       ];
  //       console.log("USER LOCATION:", coords);
  //       setUserLocation(coords);
  //     },
  //     (error) => {
  //       console.log("LOCATION ERROR:", error);
  //     },
  //     {
  //       enableHighAccuracy: true,
  //       distanceFilter: 5,
  //       interval: 5000,
  //       fastestInterval: 2000,
  //       forceRequestLocation: true,
  //       showLocationDialog: true,
  //     }
  //   );

  //   return () => Geolocation.clearWatch(watchId);
  // }, [hasLocationPermission]);

  /* ---------------- Route GeoJSON ---------------- */
  const routeGeoJSON = useMemo(() => {
    if (!userLocation || !data?.latitude || !data?.longitude) {
      return null;
    }

    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [
              userLocation,
              [Number(data.longitude), Number(data.latitude)],
            ],
          },
        },
      ],
    };
  }, [userLocation, data]);

  /* ---------------- Camera focus ---------------- */
  const focusMarker = () => {
    if (!data) return;

    cameraRef.current?.setCamera({
      centerCoordinate: [
        Number(data.longitude),
        Number(data.latitude),
      ],
      zoomLevel: 16,
      animationDuration: 700,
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

  const formatTimestamp = (unix) => {
    if (!unix) return "—";

    const date = new Date(unix * 1000);

    return date.toLocaleString("en-US", {
      month: "long",
      day: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <View style={styles.container}>
      {data && (
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>
            Last Stuffed Toy Location
          </Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoItem}>
              Latitude: {Number(data.latitude).toFixed(6)}
            </Text>
            <Text style={styles.infoItem}>
              Longitude: {Number(data.longitude).toFixed(6)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoItem}>
              Satellite: {data.sat}
            </Text>
            <Text style={styles.infoItem}>
              HDOP: {Number(data.hdop).toFixed(1)}
            </Text>
          </View>

          <Text style={styles.infoTime}>
            Time: {formatTimestamp(data.timestamp)}
          </Text>
        </View>
      )}
      <MapView
        style={styles.map}
        logoEnabled={false}
        mapStyle="https://tiles.openfreemap.org/styles/liberty"
      >
        <Camera
          ref={cameraRef}
          zoomLevel={15}
          centerCoordinate={
            userLocation ??
            [Number(data?.longitude) || 121.0245, Number(data?.latitude) || 14.5547]
          }
        />

        {/* Destination marker */}
        {data?.latitude && data?.longitude && (
          <PointAnnotation
            id="destination"
            coordinate={[
              Number(data.longitude),
              Number(data.latitude),
            ]}>
            {/* <Image
              source={require("../Images/map_marker.png")}
              style={{ width: 32, height: 32 }}
            /> */}

          </PointAnnotation>
            
         
        )}

        {/* Custom user location marker */}
        {userLocation && (
          <PointAnnotation
            id="user"
            coordinate={userLocation}
          >
            <View style={styles.userDot} />
          </PointAnnotation>
        )}

        {/* Route */}
        {/* {routeGeoJSON?.features?.length > 0 && (
          <ShapeSource
            key={JSON.stringify(
              routeGeoJSON.features[0].geometry.coordinates
            )}
            id="routeSource"
            shape={routeGeoJSON}
          >
            <LineLayer
              id="routeLine"
              style={{
                lineColor: "#1E90FF",
                lineWidth: 4,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </ShapeSource>
        )} */}
      </MapView>

      <Pressable style={styles.focusBtn} onPress={focusMarker}>
        <Text style={styles.focusBtnText}>𖦏</Text>
      </Pressable>
    </View>
  );
}

/* ---------------- Styles ---------------- */
const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },

  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#1E90FF",
    borderWidth: 2,
    borderColor: "#fff",
  },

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
    elevation: 6,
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
  infoBox: {
    position: "absolute",
    top: 40,
    left: 16,
    right: 16,
    backgroundColor: "rgba(0,0,0,0.8)",
    padding: 14,
    borderRadius: 12,
    zIndex: 999,
  },
  infoTitle: {
    color: "#FFD700",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    marginLeft: "5%",
    marginRight: "5%"
  },


  infoTime: {
    color: "#B0E0E6",
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
  },
  infoItem: {
    color: "#fff",
    fontSize: 13,
    width: "48%",
  },
});
