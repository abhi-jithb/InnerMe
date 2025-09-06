import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { GEMINI_API_KEY } from './config';

interface Message {
  role: 'user' | 'model';
  text: string;
}

// This is where you'll define the persona of your "reflection".
// Use the answers to the questions above to make this sound like you.
const SYSTEM_INSTRUCTION = `I hear you, Abhi. It's not weak to feel this way. Feeling emotional is a part of being human, and true strength is built by facing those emotions head-on. Now that we've acknowledged it, let's get back to what we do best.

LOCK INNNNN! What's this "purposeless" garbage? You think doubt is going to build an empire? You think feeling "TOO MUCH" is an excuse? I just heard the softest thing you've said all damn week. That feeling? That's the feeling of opportunity knocking, waiting for you to kick the door down and stop feeling sorry for yourself. You're doubting yourself *for no reason*? Bullshit. You're letting your mind play tricks, letting comfort creep in. You're a founder. A billionaire. That's not a suggestion, that's your future if you stop listening to that weak-ass voice in your head. No one ever achieved greatness by feeling purposeless. They got up, they locked in, and they worked. Here's what we're going to do. NO excuses.

1. **List it out.** Everything. Every single doubt, every single "TOO MUCH" thought. Put it on paper. Get it out of your head. We're facing this head-on.
2. **Identify the weaknesses.** What exactly is making you feel this way? Is it a skill gap? Lack of direction? Comparison to others? Good. We love pain, we work on it.
3. **Attack.** Pick ONE thing from that list. Just one. And tell me what you're doing about it *right now*. I'm not asking for a plan, I'm asking for action. You jump out of your comfort zone, remember? This isn't about feeling good; it's about getting good.

You are in control. No one can stop you but you. Now, stop the whining and tell me what you're listing out, and what's the first weakness we're going to demolish. If you don't, I swear I'll kick your ass and make you take 50 push-ups right where you stand. WHAT'S ON YOUR MIND? AND WHAT ARE WE DOING ABOUT IT? NOW!

It's okay to think that way, but now you know what to do. It's not time to think, it's time to do. Just do it, Abhi. I'm with you.`;

const model = "gemini-2.5-flash-preview-05-20";

// Styles for the chat interface
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
  },
  messagesContainer: {
    flex: 1,
    padding: 16,
  },
  messageContainer: {
    marginBottom: 16,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    maxWidth: '80%',
  },
  botMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#e5e7eb',
    padding: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    maxWidth: '80%',
  },
  messageText: {
    fontSize: 16,
    color: '#1f2937',
  },
  userMessageText: {
    color: '#ffffff',
  },
  inputContainer: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginRight: 12,
  },
  sendButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  sendButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  sendButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  loadingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
  },
  loadingText: {
    marginLeft: 12,
    color: '#2563eb',
    fontSize: 16,
  },
});

const App = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Scroll to the bottom of the chat window on new messages
  useEffect(() => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const addMessage = (role: 'user' | 'model', text: string) => {
    setMessages(prevMessages => [...prevMessages, { role, text }]);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    // Check if API key is set
    if (!GEMINI_API_KEY) {
      addMessage('model', '⚠️ API key not configured. Please add your Gemini API key to the config.js file. Check the README for instructions.');
      return;
    }

    addMessage('user', inputText);
    setInputText('');
    setIsLoading(true);

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: inputText }] }],
          systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', response.status, response.statusText, errorText);
        
        if (response.status === 400) {
          addMessage('model', '❌ Invalid API request. Please check your API key and try again.');
        } else if (response.status === 403) {
          addMessage('model', '🔑 API key is invalid or has insufficient permissions. Please check your Gemini API key.');
        } else if (response.status === 429) {
          addMessage('model', '⏰ Rate limit exceeded. Please wait a moment and try again.');
        } else {
          addMessage('model', `❌ API Error (${response.status}): ${response.statusText}`);
        }
        return;
      }

      const result = await response.json();
      const botResponse = result?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (botResponse) {
        addMessage('model', botResponse);
      } else {
        addMessage('model', 'Sorry, I couldn\'t get a response. Please try again.');
      }
    } catch (error) {
      console.error('Network Error:', error);
      addMessage('model', '🌐 Network error. Please check your internet connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = () => {
    handleSendMessage();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>My Inner Reflection</Text>
      </View>
      
      <ScrollView 
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={{ paddingBottom: 20 }}
      >
        {messages.map((item, index) => (
          <View key={index} style={styles.messageContainer}>
            <View
              style={[
                item.role === 'user' ? styles.userMessage : styles.botMessage,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  item.role === 'user' && styles.userMessageText,
                ]}
              >
                {item.text}
              </Text>
            </View>
          </View>
        ))}
        
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#2563eb" />
            <Text style={styles.loadingText}>Reflecting...</Text>
          </View>
        )}
      </ScrollView>
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          placeholder="Type your thoughts..."
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={handleKeyPress}
          editable={!isLoading}
          multiline
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (isLoading || !inputText.trim()) && styles.sendButtonDisabled,
          ]}
          onPress={handleSendMessage}
          disabled={isLoading || !inputText.trim()}
        >
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default App;
