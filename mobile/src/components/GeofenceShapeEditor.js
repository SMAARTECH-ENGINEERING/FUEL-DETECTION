import { StyleSheet, View } from 'react-native';
import MapView, { Circle, Marker, Polygon, Polyline } from 'react-native-maps';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';

const DEFAULT_REGION = { latitude: 20, longitude: 0, latitudeDelta: 60, longitudeDelta: 60 };

// Draws a circle (tap to place center + a radius input) or a polygon (tap to
// append vertices, min 3) directly on the map — no drag/resize gestures, no
// new dependency, just MapView's built-in onPress. The parent screen owns
// the actual center/radiusKm/polygon state (same controlled-field pattern
// as an RHF Controller) so Add/Edit screens can validate and submit it.
export default function GeofenceShapeEditor({
  type,
  center,
  radiusKm,
  onChangeCenter,
  onChangeRadiusKm,
  polygon,
  onChangePolygon,
  initialRegion,
}) {
  const handleMapPress = (event) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    const point = { lat: latitude, lng: longitude };

    if (type === 'circle') {
      onChangeCenter(point);
    } else {
      onChangePolygon([...polygon, point]);
    }
  };

  return (
    <View style={styles.container}>
      <MapView style={styles.map} initialRegion={initialRegion || DEFAULT_REGION} onPress={handleMapPress}>
        {type === 'circle' ? (
          <>
            {center ? <Marker coordinate={{ latitude: center.lat, longitude: center.lng }} pinColor="#1565C0" /> : null}
            {center && radiusKm > 0 ? (
              <Circle
                center={{ latitude: center.lat, longitude: center.lng }}
                radius={radiusKm * 1000}
                strokeColor="#1565C0"
                fillColor="#1565C022"
              />
            ) : null}
          </>
        ) : (
          <>
            {polygon.map((p, i) => (
              <Marker key={i} coordinate={{ latitude: p.lat, longitude: p.lng }} pinColor="#1565C0" title={`Point ${i + 1}`} />
            ))}
            {polygon.length >= 3 ? (
              <Polygon
                coordinates={polygon.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
                strokeColor="#1565C0"
                fillColor="#1565C022"
              />
            ) : polygon.length === 2 ? (
              <Polyline coordinates={polygon.map((p) => ({ latitude: p.lat, longitude: p.lng }))} strokeColor="#1565C0" strokeWidth={2} />
            ) : null}
          </>
        )}
      </MapView>

      {type === 'circle' ? (
        <View style={styles.controls}>
          <Text variant="bodySmall" style={styles.hint}>
            Tap the map to place the center, then set a radius.
          </Text>
          <TextInput
            label="Radius (km)"
            value={radiusKm ? String(radiusKm) : ''}
            onChangeText={(t) => onChangeRadiusKm(t ? Number(t) : null)}
            keyboardType="decimal-pad"
          />
          <HelperText type="info" visible={!center}>
            No center set yet — tap the map.
          </HelperText>
        </View>
      ) : (
        <View style={styles.controls}>
          <Text variant="bodySmall" style={styles.hint}>
            Tap the map to add vertices (at least 3). {polygon.length} point{polygon.length === 1 ? '' : 's'} added.
          </Text>
          <View style={styles.polygonButtons}>
            <Button compact disabled={polygon.length === 0} onPress={() => onChangePolygon(polygon.slice(0, -1))}>
              Undo last point
            </Button>
            <Button compact disabled={polygon.length === 0} onPress={() => onChangePolygon([])}>
              Clear
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 8,
  },
  map: {
    height: 260,
    borderRadius: 8,
  },
  controls: {
    marginTop: 8,
  },
  hint: {
    opacity: 0.6,
    marginBottom: 8,
  },
  polygonButtons: {
    flexDirection: 'row',
    gap: 8,
  },
});
