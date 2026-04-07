import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Animated,
  Easing,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { handleInput, clearInput } from "./Order.js";

const ORDERS_KEY = "dream_takeout_orders";
const FREE_ORDER_EVERY = 10;

// ─── Loyalty Progress Bar ────────────────────────────────────────────────────
function LoyaltyBar({ orders }) {
  const progress = (orders % FREE_ORDER_EVERY) / FREE_ORDER_EVERY;
  const animVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animVal, {
      toValue: progress,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const widthInterp = animVal.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  const dots = Array.from({ length: FREE_ORDER_EVERY }, (_, i) => i + 1);

  return (
    <View style={styles.loyaltyCard}>
      <Text style={styles.restaurantName}>🥢 Dream Takeout</Text>
      <Text style={styles.loyaltyTitle}>Loyalty Rewards</Text>

      <View style={styles.dotsRow}>
        {dots.map((n) => {
          const filled = n <= orders % FREE_ORDER_EVERY || (orders > 0 && orders % FREE_ORDER_EVERY === 0);
          return (
            <View
              key={n}
              style={[styles.dot, filled ? styles.dotFilled : styles.dotEmpty]}
            >
              <Text style={[styles.dotText, filled ? styles.dotTextFilled : null]}>
                {n}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: widthInterp }]} />
      </View>

      <Text style={styles.ordersCount}>
        {orders % FREE_ORDER_EVERY === 0 && orders > 0
          ? "🎉 Free order earned!"
          : `${orders % FREE_ORDER_EVERY} / ${FREE_ORDER_EVERY} orders`}
      </Text>
      <Text style={styles.ordersSubtext}>
        {FREE_ORDER_EVERY - (orders % FREE_ORDER_EVERY) === FREE_ORDER_EVERY
          ? "Start ordering to earn rewards!"
          : `${FREE_ORDER_EVERY - (orders % FREE_ORDER_EVERY)} more order${FREE_ORDER_EVERY - (orders % FREE_ORDER_EVERY) === 1 ? "" : "s"} until your FREE meal 🍱`}
      </Text>

      <Text style={styles.totalOrders}>Total orders placed: {orders}</Text>
    </View>
  );
}

// ─── Chat Bubble ─────────────────────────────────────────────────────────────
function ChatBubble({ msg }) {
  const isBot = msg.sender === "bot";
  return (
    <View style={[styles.bubbleRow, isBot ? styles.bubbleRowBot : styles.bubbleRowUser]}>
      {isBot && <Text style={styles.botAvatar}>🥢</Text>}
      <View style={[styles.bubble, isBot ? styles.bubbleBot : styles.bubbleUser]}>
        <Text style={[styles.bubbleText, isBot ? styles.bubbleTextBot : styles.bubbleTextUser]}>
          {msg.text}
        </Text>
      </View>
    </View>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function App() {
  const [orders, setOrders] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [orderComplete, setOrderComplete] = useState(false);
  const scrollRef = useRef(null);
  const fabScale = useRef(new Animated.Value(1)).current;

  // Load saved order count on mount
  useEffect(() => {
    AsyncStorage.getItem(ORDERS_KEY).then((val) => {
      if (val !== null) setOrders(parseInt(val, 10));
    });
  }, []);

  // Save whenever orders changes
  useEffect(() => {
    AsyncStorage.setItem(ORDERS_KEY, String(orders));
  }, [orders]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages]);

  // FAB pulse animation
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(fabScale, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(fabScale, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  function openChat() {
    clearInput();
    setOrderComplete(false);
    const welcome = handleInput("hello");
    setMessages(welcome.map((t) => ({ sender: "bot", text: t })));
    setModalVisible(true);
  }

  function closeChat() {
    setModalVisible(false);
    setMessages([]);
    setInputText("");
  }

  function sendMessage() {
    const text = inputText.trim();
    if (!text) return;

    const userMsg = { sender: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");

    const responses = handleInput(text);
    const botMsgs = responses.map((t) => ({ sender: "bot", text: t }));
    setMessages((prev) => [...prev, ...botMsgs]);

    // Detect order completion — "Thank you for ordering!" marks a completed order
    const isComplete = responses.some((r) => r.includes("Thank you for ordering!"));
    if (isComplete) {
      setOrderComplete(true);
      const newOrders = orders + 1;
      setOrders(newOrders);

      // Check if it's a free order milestone
      if (newOrders % FREE_ORDER_EVERY === 0) {
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            { sender: "bot", text: "🎉🎉 THIS IS YOUR 10TH ORDER — IT'S ON US! Enjoy your free meal! 🍱🎉🎉" },
          ]);
        }, 600);
      }
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#8B0000" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Dream Takeout</Text>
        <Text style={styles.headerSub}>Loyalty App</Text>
      </View>

      {/* Main content */}
      <ScrollView contentContainerStyle={styles.body}>
        <LoyaltyBar orders={orders} />

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>How it works</Text>
          <Text style={styles.infoText}>• Place an order using the chat button below</Text>
          <Text style={styles.infoText}>• Every order earns you a stamp</Text>
          <Text style={styles.infoText}>• Your 10th order is completely FREE 🎁</Text>
          <Text style={styles.infoText}>• Resets automatically after every free meal</Text>
        </View>
      </ScrollView>

      {/* FAB */}
      <Animated.View style={[styles.fabWrapper, { transform: [{ scale: fabScale }] }]}>
        <TouchableOpacity style={styles.fab} onPress={openChat} activeOpacity={0.85}>
          <Text style={styles.fabIcon}>🍱</Text>
          <Text style={styles.fabLabel}>Order</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Chat Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeChat}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>🥢 Dream Takeout</Text>
                <Text style={styles.modalSubtitle}>Order Bot</Text>
              </View>
              <TouchableOpacity onPress={closeChat} style={styles.closeBtn}>
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Messages */}
            <ScrollView
              ref={scrollRef}
              style={styles.chatScroll}
              contentContainerStyle={styles.chatContent}
              keyboardShouldPersistTaps="handled"
            >
              {messages.map((msg, i) => (
                <ChatBubble key={i} msg={msg} />
              ))}
              {orderComplete && (
                <TouchableOpacity style={styles.doneBtn} onPress={closeChat}>
                  <Text style={styles.doneBtnText}>Done — Back to Loyalty Card</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* Input */}
            {!orderComplete && (
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  value={inputText}
                  onChangeText={setInputText}
                  placeholder="Type your reply..."
                  placeholderTextColor="#aaa"
                  onSubmitEditing={sendMessage}
                  returnKeyType="send"
                />
                <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
                  <Text style={styles.sendBtnText}>Send</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const RED = "#8B0000";
const GOLD = "#C8960C";
const CREAM = "#FDF6E3";
const DARK = "#1a1a1a";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CREAM,
  },
  header: {
    backgroundColor: RED,
    paddingVertical: 18,
    paddingHorizontal: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  headerText: {
    color: GOLD,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: 1,
  },
  headerSub: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    marginTop: 2,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  body: {
    padding: 20,
    paddingBottom: 120,
  },

  // Loyalty Card
  loyaltyCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    shadowColor: RED,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: "rgba(139,0,0,0.08)",
  },
  restaurantName: {
    fontSize: 15,
    color: RED,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  loyaltyTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: DARK,
    marginBottom: 20,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  dotEmpty: {
    borderColor: "#ddd",
    backgroundColor: "#fafafa",
  },
  dotFilled: {
    borderColor: RED,
    backgroundColor: RED,
  },
  dotText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#bbb",
  },
  dotTextFilled: {
    color: "#fff",
  },
  barTrack: {
    height: 8,
    backgroundColor: "#eee",
    borderRadius: 4,
    marginBottom: 14,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: GOLD,
    borderRadius: 4,
  },
  ordersCount: {
    fontSize: 28,
    fontWeight: "900",
    color: RED,
    marginBottom: 4,
  },
  ordersSubtext: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
  },
  totalOrders: {
    fontSize: 12,
    color: "#aaa",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingTop: 10,
    marginTop: 4,
  },

  // Info Card
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: DARK,
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: "#555",
    marginBottom: 6,
    lineHeight: 20,
  },

  // FAB
  fabWrapper: {
    position: "absolute",
    bottom: 36,
    right: 28,
  },
  fab: {
    backgroundColor: RED,
    borderRadius: 30,
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: RED,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 10,
  },
  fabIcon: {
    fontSize: 22,
  },
  fabLabel: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
    letterSpacing: 0.5,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: "80%",
    overflow: "hidden",
  },
  modalHeader: {
    backgroundColor: RED,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  modalTitle: {
    color: GOLD,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  modalSubtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    gap: 8,
  },

  // Bubbles
  bubbleRow: {
    flexDirection: "row",
    marginBottom: 6,
    alignItems: "flex-end",
    gap: 6,
  },
  bubbleRowBot: {
    justifyContent: "flex-start",
  },
  bubbleRowUser: {
    justifyContent: "flex-end",
  },
  botAvatar: {
    fontSize: 18,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: "78%",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleBot: {
    backgroundColor: "#f4f4f4",
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: RED,
    borderBottomRightRadius: 4,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 21,
  },
  bubbleTextBot: {
    color: DARK,
  },
  bubbleTextUser: {
    color: "#fff",
  },

  // Done button
  doneBtn: {
    backgroundColor: GOLD,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    marginTop: 12,
  },
  doneBtnText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
  },

  // Input
  inputRow: {
    flexDirection: "row",
    padding: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    backgroundColor: "#fff",
  },
  input: {
    flex: 1,
    backgroundColor: "#f6f6f6",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    fontSize: 15,
    color: DARK,
  },
  sendBtn: {
    backgroundColor: RED,
    borderRadius: 22,
    paddingHorizontal: 18,
    justifyContent: "center",
  },
  sendBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});
