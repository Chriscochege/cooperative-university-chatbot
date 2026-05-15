import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Bot, Loader2, CreditCard, UserPlus, MessageSquare, ChevronDown, CheckCircle2, AlertCircle, UserCheck, History, PlusCircle, Receipt, Download, Menu, Building2, Sun, Moon, HelpCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function friendlyPaymentRef(value?: string) {
  if (!value) return 'Pending confirmation';
  if (value.startsWith('ws_CO_')) return `Tracking #${value.slice(-6)}`;
  return value;
}

interface Message {
  id?: number;
  text: string;
  sender: 'student' | 'leo_bot';
  timestamp?: string;
  isSystem?: boolean;
  isReceipt?: boolean;
  receiptId?: number;
}

type ChatApiErrorCode =
  | 'GEMINI_QUOTA_EXCEEDED'
  | 'AI_PROVIDER_QUOTA_EXCEEDED'
  | 'GEMINI_API_KEY_INVALID'
  | 'GEMINI_UPSTREAM_ERROR'
  | 'AI_PROVIDER_AUTH_INVALID'
  | 'AI_PROVIDER_UPSTREAM_ERROR';

interface ChatApiResponse {
  reply?: string;
  escalationRequired?: boolean;
  errorCode?: ChatApiErrorCode;
  retryAfterSeconds?: number;
  providerStatus?: number;
}

type ChatMode = 'normal' | 'admissions' | 'fees' | 'student_login';

const TYPING_INDICATORS = [
  'Checking your question',
  'Searching CUK knowledge',
  'Preparing your reply',
  'Switching AI provider',
];

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('cuk_chat_theme');
    return (saved as 'light' | 'dark') || 'light';
  });
  const [mode, setMode] = useState<ChatMode>('normal');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('cuk_chat_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [typingIndicatorIndex, setTypingIndicatorIndex] = useState(0);
  const [sessionId, setSessionId] = useState(() => {
    const saved = localStorage.getItem('cuk_chat_session');
    if (saved) return saved;
    const newId = Math.random().toString(36).substring(7);
    localStorage.setItem('cuk_chat_session', newId);
    return newId;
  });
  const [verifiedStudent, setVerifiedStudent] = useState<any>(null);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    localStorage.setItem('cuk_chat_theme', theme);
  }, [theme]);

  useEffect(() => {
    const savedStudent = localStorage.getItem('student_user');
    if (savedStudent && !verifiedStudent) {
      setVerifiedStudent(JSON.parse(savedStudent));
    }
  }, []);

  // WebSocket Connection
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'NEW_MESSAGE' && data.payload.session_id === sessionId) {
          // Messages are handled locally to avoid duplicates - only use WebSocket for typing indicators
          if (data.payload.sender === 'leo_bot') {
            setIsTyping(false);
          }
        } else if (data.type === 'BOT_TYPING' && data.payload.session_id === sessionId) {
          setIsTyping(data.payload.isTyping);
        }
      } catch (err) {
        console.error("WS Message Error:", err);
      }
    };

    return () => {
      socket.close();
    };
  }, [sessionId]);

  // Admissions Flow State
  const [admStep, setAdmStep] = useState<'idle' | 'name' | 'email' | 'phone' | 'course' | 'submitting'>('idle');
  const [tempAdmData, setTempAdmData] = useState<any>({});

  // Fee Flow State
  const [feeStep, setFeeStep] = useState<'idle' | 'admission' | 'pin' | 'amount' | 'confirm' | 'phone' | 'processing'>('idle');
  const [tempFeeData, setTempFeeData] = useState<any>({});

  // Student Login Flow State
  const [loginStep, setLoginStep] = useState<'idle' | 'admission' | 'pin' | 'logged_in'>('idle');
  const [studentReceipts, setStudentReceipts] = useState<any[]>([]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    // Save to localStorage whenever messages change
    if (messages.length > 0) {
      localStorage.setItem('cuk_chat_history', JSON.stringify(messages));
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!(isLoading || isTyping)) {
      setTypingIndicatorIndex(0);
      return;
    }

    const intervalId = window.setInterval(() => {
      setTypingIndicatorIndex((current) => (current + 1) % TYPING_INDICATORS.length);
    }, 1800);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isLoading, isTyping]);

  // Fetch session history on mount if local is empty
  useEffect(() => {
    const fetchHistory = async () => {
      if (messages.length > 0) return; // Already have local history
      
      try {
        const res = await fetch(`/api/chat/history/${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data.length > 0) {
            const historyMessages = data.map((m: any) => ({
              text: m.content,
              sender: m.sender,
              timestamp: m.timestamp
            }));
            setMessages(historyMessages);
            localStorage.setItem('cuk_chat_history', JSON.stringify(historyMessages));
          } else {
            // Initial message if no history
            const initialMsg: Message = {
              text: "Hi! I'm Leo, your CUK assistant. I help with admissions, fees, and campus info.",
              sender: 'leo_bot',
              timestamp: new Date().toISOString(),
              isSystem: true
            };
            setMessages([initialMsg]);
            localStorage.setItem('cuk_chat_history', JSON.stringify([initialMsg]));
          }
        }
      } catch (e) {
        console.error("Failed to fetch history:", e);
      }
    };
    fetchHistory();
  }, [sessionId]);

  // Handle mode changes
  useEffect(() => {
    if (messages.length > 0 && messages[messages.length-1].isSystem) {
      let text = "";
      if (mode === 'normal') {
        text = "Hi! I'm Leo, your CUK assistant. How can I help with general inquiries?";
        setFeeStep('idle');
        setAdmStep('idle');
        setLoginStep('idle');
      } else if (mode === 'admissions') {
        text = "CUK Admissions: Please provide your full name to start enrollment.";
        setAdmStep('name');
        setFeeStep('idle');
        setLoginStep('idle');
      } else if (mode === 'fees') {
        text = "Fee System: Pay via M-Pesa STK Push or Bank Transfer. Enter your Admission Number.";
        setFeeStep('admission');
        setAdmStep('idle');
        setLoginStep('idle');
      } else if (mode === 'student_login') {
        text = "Student Portal: Enter your Admission Number to log in.";
        setLoginStep('admission');
        setFeeStep('idle');
        setAdmStep('idle');
      }
      
      setMessages(prev => [...prev, {
        text,
        sender: 'leo_bot',
        timestamp: new Date().toISOString(),
        isSystem: true
      }]);
    }
  }, [mode]);

  const addBotMessage = (text: string) => {
    setMessages(prev => [...prev, { text, sender: 'leo_bot', timestamp: new Date().toISOString() }]);
  };

  const formatRetryDelay = (retryAfterSeconds?: number) => {
    if (!retryAfterSeconds || retryAfterSeconds <= 0) {
      return "Please try again in a few minutes.";
    }

    if (retryAfterSeconds < 60) {
      const seconds = Math.ceil(retryAfterSeconds);
      return `Please try again in about ${seconds} second${seconds === 1 ? '' : 's'}.`;
    }

    const minutes = Math.ceil(retryAfterSeconds / 60);
    return `Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`;
  };

  const handleFeeFlow = async (userText: string) => {
    // If already logged in, skip admission/pin steps
    if (verifiedStudent && feeStep === 'admission') {
      addBotMessage(`Hello ${verifiedStudent.full_name}. Balance: KES ${verifiedStudent.balance.toLocaleString()}. How much to pay?`);
      setFeeStep('amount');
      return;
    }

    if (feeStep === 'admission') {
      setTempFeeData({ ...tempFeeData, admissionNumber: userText });
      addBotMessage("Great. Now please enter your 4-digit Access PIN.");
      setFeeStep('pin');
    } else if (feeStep === 'pin') {
    setIsTyping(true);
    setIsLoading(true);
    try {
      // Add timeout to prevent hanging requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout

      const res = await fetch('/api/student/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ admissionNumber: tempFeeData.admissionNumber, accessCode: userText }),
          signal: controller.signal
        });

      clearTimeout(timeoutId);
        const data = await res.json();
        if (data.success) {
          setVerifiedStudent(data.student);
          addBotMessage(`✅ Verified! Hello ${data.student.full_name}. Balance: KES ${data.student.balance.toLocaleString()}. How much to pay?`);
          setFeeStep('amount');
        } else {
          addBotMessage(`Verification failed: ${data.message}. Please enter your Admission Number again.`);
          setFeeStep('admission');
        }
      } catch (e) {
        addBotMessage("Connection error. Please try again.");
        setFeeStep('admission');
      } finally {
        setIsLoading(false);
        setIsTyping(false);
        setLoadingMessage('');
      }
    } else if (feeStep === 'amount') {
      const amount = parseFloat(userText);
      if (isNaN(amount) || amount <= 0) {
        addBotMessage("Please enter a valid numeric amount.");
        return;
      }
      setTempFeeData({ ...tempFeeData, amount });
      addBotMessage(`Confirm payment: ${verifiedStudent.full_name}, Admission: ${verifiedStudent.admission_number}, Amount: KES ${amount.toLocaleString()}

Type "CONFIRM" to proceed or "CANCEL" to restart.`);
      setFeeStep('confirm');
    } else if (feeStep === 'confirm') {
      if (userText.toUpperCase() === 'CONFIRM') {
        addBotMessage("Enter your M-Pesa phone number (e.g., 0712345678) for STK Push. Or pay via bank: Co-operative Bank, Acc: 01129062663600, Branch: Karen");
        setFeeStep('phone');
      } else {
        addBotMessage("Payment cancelled. How much would you like to pay?");
        setFeeStep('amount');
      }
    } else if (feeStep === 'phone') {
      setFeeStep('processing');
      setIsTyping(true);
      setIsLoading(true);
      setLoadingMessage('Sending secure M-Pesa STK prompt...');
      try {
        const res = await fetch('/api/payment/stk-push', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            admissionNumber: tempFeeData.admissionNumber, 
            amount: tempFeeData.amount, 
            phone: userText,
            sessionId: sessionId
          })
        });
        const data = await res.json();
        if (data.success) {
          const rawRef = data.data?.CheckoutRequestID || 'N/A';
          const ref = friendlyPaymentRef(rawRef);
          addBotMessage(`Tracking: ${friendlyPaymentRef(ref)}

[Open payment status](/payment/callback?checkoutRequestId=${encodeURIComponent(rawRef)})`);
          addBotMessage(`✅ STK Push sent! Amount: KES ${tempFeeData.amount.toLocaleString()}, Ref: ${ref}. Check your phone to complete payment.`);
          // Reset after success
          setTimeout(() => {
            setFeeStep('idle');
            setMode('normal');
          }, 8000);
        } else {
          addBotMessage(`Payment failed to initiate: ${data.message || 'Please try again.'}`);
          setFeeStep('amount');
        }
      } catch (e) {
        addBotMessage("Payment error. Please try again.");
        setFeeStep('amount');
      } finally {
        setIsLoading(false);
        setIsTyping(false);
      }
    }
  };

  const handleAdmFlow = async (userText: string) => {
    if (admStep === 'name') {
      setTempAdmData({ ...tempAdmData, fullName: userText });
      addBotMessage("Thank you. What is your Email Address?");
      setAdmStep('email');
    } else if (admStep === 'email') {
      setTempAdmData({ ...tempAdmData, email: userText });
      addBotMessage("And your Phone Number?");
      setAdmStep('phone');
    } else if (admStep === 'phone') {
      setTempAdmData({ ...tempAdmData, phone: userText });
      addBotMessage("Which Course are you interested in?");
      setAdmStep('course');
    } else if (admStep === 'course') {
      setAdmStep('submitting');
      setIsTyping(true);
      setIsLoading(true);
      try {
        const res = await fetch('/api/admissions/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...tempAdmData, course: userText })
        });
        const data = await res.json();
        if (data.success) {
          addBotMessage("Your admissions request has been submitted! Our staff will contact you soon. Returning to normal mode.");
          setTimeout(() => {
            setAdmStep('idle');
            setMode('normal');
          }, 4000);
        } else {
          addBotMessage("Something went wrong. Please try again.");
          setAdmStep('name');
        }
      } catch (e) {
        addBotMessage("Connection error. Please try again.");
        setAdmStep('name');
      } finally {
        setIsLoading(false);
        setIsTyping(false);
      }
    }
  };

  const handleStudentLoginFlow = async (userText: string) => {
    // If already logged in, show status
    if (verifiedStudent && loginStep === 'admission') {
      addBotMessage(`You are already logged in as ${verifiedStudent.full_name}. Type "LOGOUT" to exit.`);
      setLoginStep('logged_in');
      return;
    }

    if (loginStep === 'admission') {
      setTempFeeData({ ...tempFeeData, admissionNumber: userText });
      addBotMessage("Please enter your 4-digit Access PIN.");
      setLoginStep('pin');
    } else if (loginStep === 'pin') {
      setIsTyping(true);
      setIsLoading(true);
      try {
        const res = await fetch('/api/student/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ admissionNumber: tempFeeData.admissionNumber, accessCode: userText })
        });
        const data = await res.json();
        if (data.success) {
          setVerifiedStudent(data.student);
          addBotMessage(`Welcome ${data.student.full_name}! Course: ${data.student.course}, Balance: KES ${data.student.balance.toLocaleString()}. Loading receipts...`);
          
          const recRes = await fetch(`/api/student/receipts/${data.student.admission_number}`);
          const recData = await recRes.json();
          setStudentReceipts(recData);
          
          if (recData.length > 0) {
            addBotMessage(`Your recent receipts:`);
            recData.slice(0, 5).forEach((r: any) => {
              const date = new Date(r.timestamp).toLocaleDateString();
              const amount = r.amount.toLocaleString();
              const ref = friendlyPaymentRef(r.mpesa_receipt || r.reference || r.checkout_request_id);
              const receiptMsg = `📄 ${date}: KES ${amount} (Ref: ${ref})`;
              
              setMessages(prev => [...prev, { 
                text: receiptMsg, 
                sender: 'leo_bot', 
                timestamp: new Date().toISOString(),
                isReceipt: true,
                receiptId: r.id
              }]);
            });
            addBotMessage(`Type "LOGOUT" to exit or ask me anything else.`);
          } else {
            addBotMessage("No recent receipts found. Type \"LOGOUT\" to exit or ask me anything else.");
          }
          setLoginStep('logged_in');
        } else {
          addBotMessage(`Login failed: ${data.message}. Please enter your Admission Number again.`);
          setLoginStep('admission');
        }
      } catch (e) {
        addBotMessage("Connection error. Please try again.");
        setLoginStep('admission');
      } finally {
        setIsLoading(false);
        setIsTyping(false);
      }
    } else if (loginStep === 'logged_in') {
      if (userText.toUpperCase() === 'LOGOUT') {
        setVerifiedStudent(null);
        setLoginStep('idle');
        setMode('normal');
        addBotMessage("Logged out successfully. Returning to normal mode.");
      } else {
        // Handle normal chat while logged in
        handleSendMessageInternal(userText);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isLoading) return;
    const userText = message;
    setMessage('');
    handleSendMessageInternal(userText);
  };

  const handleSendMessageInternal = async (userText: string) => {
    // Add user message to local UI
    const userMsg: Message = { text: userText, sender: 'student', timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);

    if (mode === 'fees' && feeStep !== 'idle') {
      handleFeeFlow(userText);
      return;
    }

    if (mode === 'admissions' && admStep !== 'idle') {
      handleAdmFlow(userText);
      return;
    }

    if (mode === 'student_login' && loginStep !== 'idle' && loginStep !== 'logged_in') {
      handleStudentLoginFlow(userText);
      return;
    }
    
    if (mode === 'student_login' && loginStep === 'logged_in' && userText.toUpperCase() === 'LOGOUT') {
      handleStudentLoginFlow(userText);
      return;
    }
    
    setIsTyping(true);
    setIsLoading(true);
    setLoadingMessage('');

    // Show status message after 3 seconds if still loading
      const statusTimeout = setTimeout(() => {
      if (isLoading) {
        setLoadingMessage('Trying backup provider...');
      }
    }, 3000);

    try {
      // Push to Local API
      const systemMessages = messages.filter(m => m.isSystem);
      const conversationMessages = messages.filter(m => !m.isSystem).slice(-10); // Reduced to 10
      const recentMessages = [...systemMessages, ...conversationMessages];

      const history = recentMessages.map(m => ({
        role: m.sender === 'student' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      // Only send student info when actually relevant (logged in or in fee/admission flows)
      const shouldSendStudentInfo = verifiedStudent && (
        mode === 'fees' || mode === 'student_login' || loginStep === 'logged_in'
      );

// Add timeout to prevent hanging requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        console.log('Aborting request due to timeout');
        controller.abort();
      }, 45000); // 15 second timeout

      console.log('Making API request...');
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history,
          sessionId,
          studentInfo: shouldSendStudentInfo ? {
            name: verifiedStudent.full_name,
            course: verifiedStudent.course,
            balance: verifiedStudent.balance,
            admissionNumber: verifiedStudent.admission_number
          } : null
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      console.log('Request completed successfully');
      
      const data: ChatApiResponse = await response.json();

      if (data.errorCode === 'GEMINI_QUOTA_EXCEEDED' || data.errorCode === 'AI_PROVIDER_QUOTA_EXCEEDED') {
        const baseReply = data.reply || "I'm sorry, Leo has reached the current usage limit.";
        addBotMessage(`${baseReply} ${formatRetryDelay(data.retryAfterSeconds)}`.trim());
        clearTimeout(statusTimeout);
        setLoadingMessage('');
        return;
      }

      let aiResponse = data.reply || "I'm sorry, I couldn't process that.";

      // 3. Handle verification tag silently
      const verifyMatch = aiResponse.match(/\[VERIFY_STUDENT:(.*?):(.*?)\]/);
      if (verifyMatch) {
        const [fullTag, admissionNumber, accessCode] = verifyMatch;
        
        // Hide the tag from the final message
        const cleanResponse = aiResponse.replace(fullTag, "").trim();
        if (cleanResponse) {
          addBotMessage(cleanResponse);
        }

        // Perform background verification
        try {
          const verifyRes = await fetch('/api/student/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ admissionNumber, accessCode })
          });
          const verifyData = await verifyRes.json();
          
          if (verifyData.success) {
            setVerifiedStudent(verifyData.student);
            addBotMessage(`✅ **Verified!**\nHello ${verifyData.student.full_name}. Your current fee balance is **KES ${verifyData.student.balance.toLocaleString()}**.\n\nWould you like to make a payment? If so, how much?`);
            // If we were in normal mode, we might want to switch to fee flow steps if they want to pay
            // But for now, let's just show the balance as requested.
          } else {
            addBotMessage(`❌ **Verification Failed:** ${verifyData.message}. Please check your Admission Number and PIN.`);
          }
        } catch (e) {
          addBotMessage("❌ I encountered an error while verifying your details. Please try again.");
        }
        return; // Exit early as we've handled the response
      }

      // Handle STK Push tag silently
      const stkPushMatch = aiResponse.match(/\[INITIATE_STK_PUSH:(.*?):(.*?)\]/);
      if (stkPushMatch) {
        const [fullTag, amountStr, phone] = stkPushMatch;
        const amount = parseFloat(amountStr);
        
        // Hide the tag from the final message
        const cleanResponse = aiResponse.replace(fullTag, "").trim();
        if (cleanResponse) {
          addBotMessage(cleanResponse);
        }

        if (!verifiedStudent) {
          addBotMessage("❌ You need to verify your admission number first before paying.");
          return;
        }

        // Perform STK Push
        try {
          setLoadingMessage('Sending secure M-Pesa STK prompt...');
          const res = await fetch('/api/payment/stk-push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              admissionNumber: verifiedStudent.admission_number, 
              amount, 
              phone,
              sessionId
            })
          });
          const data = await res.json();
          if (data.success) {
            const rawRef = data.data?.CheckoutRequestID || 'N/A';
            const ref = friendlyPaymentRef(rawRef);
            addBotMessage(`Tracking: ${friendlyPaymentRef(ref)}

[Open payment status](/payment/callback?checkoutRequestId=${encodeURIComponent(rawRef)})`);
            addBotMessage(`STK Push initiated successfully.\n- Amount: KES ${amount.toLocaleString()}\n- Tracking: ${ref}\n\nPlease check your phone to complete the payment. Your balance will update automatically once confirmed.`);
          } else {
            addBotMessage(`❌ Payment failed to initiate: ${data.message || 'Please try again.'}`);
          }
        } catch (e) {
          addBotMessage("❌ Payment error. Please try again.");
        }
        setLoadingMessage('');
        return;
      }

      // 4. Add bot message to local UI
      addBotMessage(aiResponse);

      // Clear status timeout
      clearTimeout(statusTimeout);
      setLoadingMessage('');

    } catch (error: any) {
      console.error("Error handling message:", error);
      clearTimeout(statusTimeout);
      setLoadingMessage('');
      
      if (error?.name === 'AbortError') {
        addBotMessage("⏰ Request timed out. The server is taking too long to respond. Please try again.");
      } else {
        addBotMessage("I'm sorry, I'm having trouble connecting right now. Please try again later.");
      }
    } finally {
      setIsLoading(false);
      setIsTyping(false);
      setLoadingMessage('');
    }
  };

  const startNewChat = () => {
    const newId = Math.random().toString(36).substring(7);
    localStorage.setItem('cuk_chat_session', newId);
    localStorage.removeItem('cuk_chat_history');
    setSessionId(newId);
    const initialMsg: Message = {
      text: "Hi! I'm Leo, your CUK assistant. How can I help you today?",
      sender: 'leo_bot',
      timestamp: new Date().toISOString()
    };
    setMessages([initialMsg]);
    localStorage.setItem('cuk_chat_history', JSON.stringify([initialMsg]));
    setMode('normal');
    setVerifiedStudent(null);
    setFeeStep('idle');
    setAdmStep('idle');
    setLoginStep('idle');
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 font-sans">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className={cn(
              "mb-4 w-[calc(100vw-32px)] sm:w-[400px] h-[600px] rounded-3xl shadow-2xl border flex flex-col overflow-hidden transition-colors duration-300",
              theme === 'light' ? "bg-cuk-white border-black/5" : "bg-cuk-charcoal border-white/10"
            )}
          >
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-cuk-green to-[#004d00] text-cuk-white flex items-center justify-between shadow-xl relative z-50">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-11 h-11 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/20 shadow-inner">
                    <Bot size={24} className="text-cuk-gold animate-pulse" />
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-cuk-green rounded-full shadow-sm"></div>
                </div>
                <div>
                  <h3 className="font-black text-sm tracking-tight leading-none mb-1">Leo Assistant</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-cuk-gold rounded-full animate-pulse"></div>
                    <span className="text-[9px] font-black uppercase tracking-[0.2em] text-cuk-gold/80">CUK Smart Bot</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setShowHelp(!showHelp)}
                  title="Help & Info"
                  className={cn("p-2 rounded-xl transition-all", showHelp && "bg-white/20")}
                >
                  <HelpCircle size={18} />
                </button>

                <button 
                  onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                  title="Toggle Theme"
                  className="p-2 hover:bg-white/10 rounded-xl transition-all"
                >
                  {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                </button>

                <button 
                  onClick={startNewChat}
                  title="New Chat"
                  className="p-2 hover:bg-white/10 rounded-xl transition-all"
                >
                  <PlusCircle size={18} />
                </button>

                <button 
                  onClick={() => setShowHistory(!showHistory)}
                  title="Chat History"
                  className={cn("p-2 rounded-xl transition-all", showHistory && "bg-white/20")}
                >
                  <History size={18} />
                </button>

                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-xl transition-all"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Mode Selector - Segmented Control */}
            <div className={cn(
              "p-2 border-b transition-colors duration-300",
              theme === 'light' ? "bg-gray-50 border-black/5" : "bg-[#252525] border-white/5"
            )}>
              <div className="flex gap-1 bg-black/5 p-1 rounded-2xl">
                <ModeButton 
                  active={mode === 'normal'} 
                  onClick={() => setMode('normal')} 
                  icon={<MessageSquare size={14} />} 
                  label="General"
                  theme={theme}
                />
                <ModeButton 
                  active={mode === 'admissions'} 
                  onClick={() => setMode('admissions')} 
                  icon={<UserPlus size={14} />} 
                  label="Admissions"
                  theme={theme}
                />
                <ModeButton 
                  active={mode === 'fees'} 
                  onClick={() => setMode('fees')} 
                  icon={<CreditCard size={14} />} 
                  label="Fees"
                  theme={theme}
                />
                <ModeButton 
                  active={mode === 'student_login'} 
                  onClick={() => setMode('student_login')} 
                  icon={<UserCheck size={14} />} 
                  label="Login"
                  theme={theme}
                />
              </div>
            </div>

            {/* Messages - Gemini Look */}
            <div 
              ref={scrollRef}
              className={cn(
                "flex-1 overflow-y-auto p-6 space-y-8 relative transition-colors duration-300",
                theme === 'light' ? "bg-white" : "bg-[#1a1a1a]"
              )}
            >
              <AnimatePresence>
                {showHelp && (
                  <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className={cn(
                      "absolute inset-0 z-[70] p-8 overflow-y-auto transition-colors duration-300",
                      theme === 'light' ? "bg-white" : "bg-cuk-charcoal"
                    )}
                  >
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <HelpCircle className="text-cuk-green" size={24} />
                        <h3 className="text-sm font-black uppercase tracking-widest text-cuk-green">How to use Leo</h3>
                      </div>
                      <button onClick={() => setShowHelp(false)} className="text-gray-400 hover:text-cuk-green">
                        <X size={20} />
                      </button>
                    </div>
                    
                    <div className="space-y-8">
                      <HelpSection 
                        title="Chat Modes" 
                        items={[
                          { label: "General Chat", desc: "Ask anything about CUK, courses, or campus life." },
                          { label: "Admissions", desc: "Submit an enrollment request directly to our team." },
                          { label: "Fee Inquiry", desc: "Check balance and pay fees via M-Pesa STK Push." },
                          { label: "Student Login", desc: "Access your student records and receipts." }
                        ]}
                      />
                      <HelpSection 
                        title="Quick Tips" 
                        items={[
                          { label: "Verification", desc: "Use your Admission Number and 4-digit PIN to access secure features." },
                          { label: "Payments", desc: "Enter the amount and your phone number to receive an M-Pesa prompt." },
                          { label: "History", desc: "Click the clock icon to see your past messages in this session." }
                        ]}
                      />
                    </div>
                    
                    <button 
                      onClick={() => setShowHelp(false)}
                      className="w-full mt-10 bg-cuk-green text-cuk-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-cuk-charcoal transition-all"
                    >
                      Got it, thanks!
                    </button>
                  </motion.div>
                )}

                {showHistory && (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className={cn(
                      "absolute inset-0 z-40 p-6 overflow-y-auto transition-colors duration-300",
                      theme === 'light' ? "bg-white" : "bg-[#1a1a1a]"
                    )}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xs font-black uppercase tracking-widest text-cuk-green">Chat History</h3>
                      <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-cuk-green">
                        <X size={16} />
                      </button>
                    </div>
                    <div className="space-y-4">
                      {messages.length === 0 ? (
                        <p className="text-xs text-gray-400 italic">No history found.</p>
                      ) : (
                        messages.map((msg, i) => (
                          <div key={i} className="border-b border-black/5 pb-2">
                            <p className="text-[10px] font-bold text-cuk-green uppercase mb-1">{msg.sender === 'student' ? 'You' : 'Leo'}</p>
                            <div className={cn(
                              "prose prose-sm max-w-none prose-p:my-0 prose-p:text-xs line-clamp-2",
                              theme === 'light' ? "prose-p:text-cuk-charcoal" : "prose-p:text-white/70"
                            )}>
                              <ReactMarkdown>{msg.text}</ReactMarkdown>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {messages.map((msg, i) => (
                <MessageBubble key={i} msg={msg} theme={theme} />
              ))}
              
              {(isLoading || isTyping) && (
                <div className="flex justify-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-cuk-green/10 flex items-center justify-center flex-shrink-0">
                    <Bot size={18} className="text-cuk-green" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 py-2">
                      <motion.div
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="w-1.5 h-1.5 bg-cuk-green rounded-full"
                      />
                      <motion.div
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
                        className="w-1.5 h-1.5 bg-cuk-green rounded-full"
                      />
                      <motion.div
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }}
                        className="w-1.5 h-1.5 bg-cuk-green rounded-full"
                      />
                    </div>
                    <div className="text-xs font-medium text-cuk-green/80">
                      {TYPING_INDICATORS[typingIndicatorIndex]}
                    </div>
                    {loadingMessage && (
                      <div className="text-xs text-gray-500 italic">
                        {loadingMessage}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className={cn(
              "p-5 border-t transition-colors duration-300",
              theme === 'light' ? "bg-white border-black/5" : "bg-[#1a1a1a] border-white/10"
            )}>
              <form 
                onSubmit={handleSendMessage} 
                className="relative flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      mode === 'fees' ? "Enter details..." : "Ask Leo anything..."
                    }
                    className={cn(
                      "w-full border rounded-2xl pl-4 pr-4 py-3.5 text-[16px] sm:text-sm focus:ring-2 outline-none transition-all placeholder:text-gray-400 font-medium shadow-inner",
                      theme === 'light' 
                        ? "bg-cuk-gray/40 border-black/5 focus:bg-white focus:ring-cuk-green/20" 
                        : "bg-white/5 border-white/10 text-white focus:bg-white/10 focus:ring-cuk-gold/20"
                    )}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !message.trim()}
                  className="p-3.5 bg-cuk-green text-white rounded-2xl hover:bg-[#004d00] transition-all disabled:opacity-50 shadow-xl shadow-cuk-green/20 active:scale-95 flex-shrink-0"
                >
                  <Send size={18} />
                </button>
              </form>
              <div className="flex items-center justify-center gap-2 mt-4">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-gray-100 to-transparent"></div>
                <p className="text-[8px] text-gray-400 font-black uppercase tracking-[0.3em]">
                  CUK AI Assistant
                </p>
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-gray-100 to-transparent"></div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-14 h-14 sm:w-16 sm:h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300",
          isOpen 
            ? "bg-cuk-white text-cuk-green border border-black/5 rotate-90" 
            : "bg-cuk-green text-cuk-gold hover:shadow-cuk-green/20"
        )}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={28} />}
      </motion.button>
    </div>
  );
}

function MessageBubble({ msg, theme }: { msg: Message, theme: 'light' | 'dark' }) {
  if (msg.isSystem) {
    return (
      <div className="flex justify-center my-6 px-4">
        <div className={cn(
          "text-[9px] font-black uppercase tracking-[0.3em] px-5 py-2.5 rounded-2xl border text-center max-w-[80%]",
          theme === 'light' 
            ? "bg-cuk-gray/30 border-black/5 text-gray-400 shadow-sm" 
            : "bg-white/5 border-white/5 text-white/30 shadow-inner"
        )}>
          {msg.text}
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex flex-col gap-2",
      msg.sender === 'student' ? "items-end" : "items-start"
    )}>
      <div className={cn(
        "flex items-center gap-2 mb-1 px-1",
        msg.sender === 'student' && "flex-row-reverse"
      )}>
        {msg.sender === 'leo_bot' && (
          <div className="w-6 h-6 rounded-lg bg-cuk-green/10 flex items-center justify-center">
            <Bot size={14} className="text-cuk-green" />
          </div>
        )}
        <span className={cn(
          "text-[9px] font-black uppercase tracking-widest opacity-40",
          theme === 'light' ? "text-gray-500" : "text-white/50"
        )}>
          {msg.sender === 'student' ? 'You' : 'Leo Assistant'} • {new Date(msg.timestamp || "").toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      
      <div
        className={cn(
          "max-w-[85%] text-[12px] sm:text-sm leading-relaxed p-5 rounded-3xl shadow-sm transition-all hover:shadow-md",
          msg.sender === 'student' 
            ? "bg-cuk-green text-cuk-white rounded-tr-none" 
            : theme === 'light'
              ? "bg-cuk-gray/40 text-cuk-charcoal rounded-tl-none border border-black/5 backdrop-blur-sm"
              : "bg-white/5 text-white/90 rounded-tl-none border border-white/5 backdrop-blur-sm"
        )}
      >
        <div className={cn(
          "prose prose-sm max-w-none prose-p:leading-relaxed prose-p:my-0 prose-headings:my-1 prose-ul:my-1 prose-li:my-0 prose-strong:font-black",
          msg.sender === 'student' ? "prose-invert" : theme === 'light' ? "prose-cuk" : "prose-invert"
        )}>
          <ReactMarkdown>{msg.text}</ReactMarkdown>
        </div>
        
        {msg.isReceipt && (
          <div className={cn(
            "mt-4 p-4 rounded-2xl border backdrop-blur-sm",
            theme === 'light' ? "bg-white/50 border-cuk-green/10" : "bg-black/20 border-white/10"
          )}>
            <div className="flex items-center gap-3 mb-3">
              <Receipt className="text-cuk-green" size={20} />
              <span className="text-[10px] font-black uppercase tracking-widest text-cuk-green">Official Payment Receipt</span>
            </div>
            <button
              onClick={() => window.open(`/api/student/receipt/download/${msg.receiptId}`, '_blank')}
              className="w-full flex items-center justify-center gap-2 bg-cuk-green text-cuk-white px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-cuk-charcoal transition-all shadow-lg active:scale-95"
            >
              <Download size={14} />
              Download Receipt (PDF)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ModeButton({ active, onClick, icon, label, theme }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, theme: 'light' | 'dark' }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex-1 flex flex-col items-center justify-center py-2 rounded-xl transition-all gap-1",
        active 
          ? "bg-cuk-green text-cuk-white shadow-lg scale-[1.02]" 
          : theme === 'light' ? "text-gray-400 hover:bg-black/5" : "text-white/40 hover:bg-white/5"
      )}
    >
      {icon}
      <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
    </button>
  );
}

function ModeItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all",
        active ? "bg-cuk-green text-cuk-white" : "hover:bg-black/5 text-gray-600"
      )}
    >
      {icon}
      {label}
      {active && <div className="ml-auto w-1.5 h-1.5 bg-cuk-gold rounded-full" />}
    </button>
  );
}

function HelpSection({ title, items }: { title: string, items: { label: string, desc: string }[] }) {
  return (
    <div className="space-y-4">
      <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-cuk-gold">{title}</h4>
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="space-y-1">
            <p className="text-[11px] font-black text-cuk-green uppercase tracking-tight">{item.label}</p>
            <p className="text-[11px] text-gray-400 font-medium leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
