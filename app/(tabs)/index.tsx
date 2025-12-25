import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

const COLORS = [
  '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', 
  '#00FFFF', '#FFA500', '#800080', '#008000', '#FFC0CB'
];

interface TouchPoint {
  id: string;
  x: number;
  y: number;
  color: string;
}

// Component hiệu ứng sóng lan tỏa (Ripple)
const RippleEffect = ({ color }: { color: string }) => {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0.8);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(2.5, { duration: 1500, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    opacity.value = withRepeat(
      withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.ripple,
        { backgroundColor: color },
        animatedStyle,
      ]}
    />
  );
};

// Component hạt pháo hoa
const Particle = ({ x, y, color, angle }: { x: number, y: number, color: string, angle: number }) => {
  const distance = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    // Bay ra xa ngẫu nhiên từ 100-200px
    const randomDist = 100 + Math.random() * 100;
    distance.value = withTiming(randomDist, { duration: 800, easing: Easing.out(Easing.exp) });
    opacity.value = withTiming(0, { duration: 800 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const rad = (angle * Math.PI) / 180;
    const translateX = distance.value * Math.cos(rad);
    const translateY = distance.value * Math.sin(rad);

    return {
      transform: [{ translateX }, { translateY }],
      opacity: opacity.value,
    };
  });

  return (
    <Animated.View style={[styles.particle, { left: x, top: y, backgroundColor: color }, animatedStyle]} />
  );
};

const ArrowIndicator = ({ angle }: { angle: number }) => {
  const offset = useSharedValue(20);

  useEffect(() => {
    offset.value = withRepeat(
      withSequence(withTiming(0, { duration: 500 }), withTiming(20, { duration: 500 })),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${angle}deg` }, { translateY: -offset.value }],
  }));

  return (
    <Animated.View style={[styles.arrowContainer, animatedStyle]}>
       <Svg height="40" width="40" viewBox="0 0 24 24">
         <Path d="M12 2L2 12h7v8h6v-8h7L12 2z" fill="white" stroke="black" strokeWidth="1" />
       </Svg>
    </Animated.View>
  );
};

const FingerCircle = ({ x, y, color, isWinner }: { x: number, y: number, color: string, isWinner: boolean }) => {
  const scale = useSharedValue(0);
  
  useEffect(() => {
    scale.value = withSpring(1);
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: isWinner ? withRepeat(withTiming(1.3, { duration: 300 }), -1, true) : scale.value }],
    borderWidth: isWinner ? 5 : 0,
  }));

  return (
    <View style={{ position: 'absolute', left: x - 40, top: y - 40 }}>
       {/* Hiệu ứng sóng chỉ hiện khi chưa thắng */}
       {!isWinner && <RippleEffect color={color} />}
       
       <Animated.View
        style={[
          styles.circle,
          {
            backgroundColor: color,
            borderColor: 'white',
          },
          animatedStyle,
        ]}
      >
        {isWinner && (
            <>
                <ArrowIndicator angle={0} />
                <ArrowIndicator angle={90} />
                <ArrowIndicator angle={180} />
                <ArrowIndicator angle={270} />
            </>
        )}
      </Animated.View>
    </View>
  );
};

export default function App() {
  const [touches, setTouches] = useState<Map<string, TouchPoint>>(new Map());
  const [gameState, setGameState] = useState<'idle' | 'holding' | 'counting' | 'winner'>('idle');
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(3);
  
  const [particles, setParticles] = useState<{id: string, x: number, y: number, color: string, angle: number}[]>([]);

  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Ref để khóa kết quả (không cho reset ngay lập tức)
  const resultLockRef = useRef<boolean>(false);

  // Cleanup timer khi unmount
  useEffect(() => {
    return () => {
        if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
        if (countTimerRef.current) clearInterval(countTimerRef.current);
    };
  }, []);

  // Hàm helper để cập nhật vị trí ngón tay
  const updateTouchesState = (e: any) => {
    const newTouches = new Map();
    const activeTouches = e.nativeEvent.touches;

    for (let i = 0; i < activeTouches.length; i++) {
        const touch = activeTouches[i];
        const colorIndex = parseInt(touch.identifier) % COLORS.length;
        newTouches.set(touch.identifier, {
            id: touch.identifier,
            x: touch.locationX,
            y: touch.locationY,
            color: COLORS[colorIndex]
        });
    }
    setTouches(newTouches);
    return newTouches;
  };

  // Logic Auto-Start khi số lượng ngón tay thay đổi
  useEffect(() => {
    if (gameState === 'winner') return;

    if (touches.size >= 2) {
        if (gameState === 'idle') {
            setGameState('holding');
            holdTimerRef.current = setTimeout(() => {
                startCountdown();
            }, 1500);
        }
    } else {
        if (gameState === 'holding' || gameState === 'counting') {
            if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
            if (countTimerRef.current) clearInterval(countTimerRef.current);
            setGameState('idle');
            setCountdown(3);
        }
    }
  }, [touches.size]);

  // Xử lý khi bắt đầu chạm (Touch Start)
  const handleTouchStart = (e: any) => {
    if (gameState === 'winner') {
        // Nếu đang khóa kết quả thì không làm gì cả
        if (resultLockRef.current) return;
        
        // Nếu hết khóa, chạm vào màn hình sẽ reset game
        resetGame();
        return;
    }
    updateTouchesState(e);
  };

  // Xử lý khi di chuyển ngón tay (Touch Move)
  const handleTouchMove = (e: any) => {
    // KHI ĐÃ THẮNG: Bỏ qua hoàn toàn sự kiện di chuyển
    // Điều này giúp giữ nguyên màn hình kết quả dù người dùng rung tay
    if (gameState === 'winner') return;
    
    updateTouchesState(e);
  };

  // Xử lý khi nhấc ngón tay (Touch End/Cancel)
  const handleTouchEnd = (e: any) => {
    // KHI ĐÃ THẮNG: Bỏ qua sự kiện nhấc tay
    // Màn hình sẽ "đóng băng" vị trí các ngón tay tại thời điểm thắng
    if (gameState === 'winner') return;

    updateTouchesState(e);
  };

  const startCountdown = () => {
    setGameState('counting');
    setCountdown(3);

    countTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
            if (prev === 1) {
                clearInterval(countTimerRef.current!);
                pickWinner();
                return 0;
            }
            return prev - 1;
        });
    }, 1000);
  };

  const pickWinner = () => {
    const touchIds = Array.from(touches.keys());
    if (touchIds.length === 0) {
        setGameState('idle');
        return;
    }
    
    // Logic Random
    const randomIndex = Math.floor(Math.random() * touchIds.length);
    const selectedId = touchIds[randomIndex];
    const winnerTouch = touches.get(selectedId);
    
    setWinnerId(selectedId);
    setGameState('winner');

    // Kích hoạt khóa kết quả trong 2.5 giây
    resultLockRef.current = true;
    setTimeout(() => {
        resultLockRef.current = false;
    }, 2500);

    // Tạo hiệu ứng nổ pháo hoa
    if (winnerTouch) {
        const newParticles = [];
        for (let i = 0; i < 20; i++) {
            newParticles.push({
                id: `p-${i}`,
                x: winnerTouch.x,
                y: winnerTouch.y,
                color: winnerTouch.color,
                angle: (360 / 20) * i,
            });
        }
        setParticles(newParticles);
    }
  };

  const resetGame = () => {
    setGameState('idle');
    setWinnerId(null);
    setCountdown(3);
    setParticles([]);
    setTouches(new Map());
    resultLockRef.current = false;
  };

  return (
    <View 
        style={styles.container}
        // Tách riêng từng handler để kiểm soát logic tốt hơn
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
    >
      <StatusBar hidden />
      
      <View style={styles.centerContent}>
        {gameState === 'idle' && (
            <Text style={styles.guideText}>Đặt ngón tay lên màn hình</Text>
        )}
        
        {gameState === 'holding' && (
             <Text style={styles.holdingText}>Giữ nguyên...</Text>
        )}

        {gameState === 'counting' && (
            <Text style={styles.countdownText}>{countdown}</Text>
        )}

        {gameState === 'winner' && (
            <Text style={styles.winnerText}>WINNER!</Text>
        )}
      </View>

      {/* Render Particles */}
      {particles.map((p) => (
          <Particle key={p.id} x={p.x} y={p.y} color={p.color} angle={p.angle} />
      ))}

      {/* Render Fingers */}
      {Array.from(touches.values()).map((touch) => (
        <FingerCircle 
            key={touch.id} 
            x={touch.x} 
            y={touch.y} 
            color={touch.color}
            isWinner={gameState === 'winner' && winnerId === touch.id}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
  },
  centerContent: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center',
    zIndex: -1,
  },
  guideText: {
    color: '#666',
    fontSize: 20,
    fontWeight: '500',
  },
  holdingText: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
    opacity: 0.8,
  },
  countdownText: {
    fontSize: 120,
    fontWeight: 'bold',
    color: '#fff',
  },
  winnerText: {
    fontSize: 60,
    fontWeight: 'bold',
    color: '#FFD700',
    textShadowColor: 'rgba(255, 215, 0, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  circle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
    elevation: 8,
  },
  ripple: {
    position: 'absolute',
    width: 80, height: 80,
    borderRadius: 40,
    top: 0, left: 0,
  },
  arrowContainer: {
    position: 'absolute',
    top: -60, left: 20,
    width: 40, height: 40,
    justifyContent: 'center', alignItems: 'center',
    transformOrigin: 'center center',
  },
  particle: {
    position: 'absolute',
    width: 10, height: 10,
    borderRadius: 5,
  }
});