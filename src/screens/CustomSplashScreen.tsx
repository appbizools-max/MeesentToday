import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet, Dimensions, Image } from 'react-native';

const { width } = Dimensions.get('window');

export default function CustomSplashScreen({ onFinish }: { onFinish: () => void }) {
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    // 1. Logo zoom & fade in
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 10,
        friction: 2,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 2. Text slide up
      Animated.spring(textTranslateY, {
        toValue: 0,
        tension: 20,
        friction: 5,
        useNativeDriver: true,
      }).start();

      // 3. Finish splash screen after 2 seconds
      setTimeout(() => {
        onFinish();
      }, 2000);
    });
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: '#ffffff' }]}>
      <Animated.View style={[styles.logoContainer, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}>
        <Image 
          source={require('../../assets/icon.png')} 
          style={styles.actualLogo} 
          resizeMode="contain" 
        />
        <Text style={styles.brandName}>Messent</Text>
      </Animated.View>
      
      <Animated.View style={{ transform: [{ translateY: textTranslateY }], opacity: opacityAnim }}>
        <Text style={styles.tagline}>Local Needs & Jobs</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  actualLogo: {
    width: 140,
    height: 140,
    marginBottom: 16,
  },
  brandName: {
    fontSize: 42,
    fontWeight: '900',
    color: '#bc36ad',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 16,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 2,
    textTransform: 'uppercase',
  }
});
