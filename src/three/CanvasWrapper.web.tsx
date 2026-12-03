import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

interface Props {
  children: ReactNode;
  onPointerDown?: (x: number, y: number) => void;
  onPointerMove?: (x: number, y: number) => void;
  onPointerUp?: () => void;
}

export function CanvasWrapper({ children, onPointerDown, onPointerMove, onPointerUp }: Props) {
  return (
    <View
      style={styles.root}
      onStartShouldSetResponder={() => Boolean(onPointerDown)}
      onMoveShouldSetResponder={() => Boolean(onPointerMove)}
      onResponderGrant={(e) => onPointerDown?.(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      onResponderMove={(e) => onPointerMove?.(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      onResponderRelease={() => onPointerUp?.()}
      onResponderTerminate={() => onPointerUp?.()}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [1.55, 0.72, 4.95], fov: 40, near: 0.1, far: 40 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        {children}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
