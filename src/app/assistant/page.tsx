'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Send,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';

import { sendAssistantMessage } from '@/app/actions';
import { SOIL_TYPES, SUPPORTED_CROPS } from '@/lib/agri-data';
import type { SupportedLanguage } from '@/lib/schema';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  topic?: string;
  followUpQuestions?: string[];
};

const LANG_CONFIG: Record<
  SupportedLanguage,
  {
    label: string;
    speechLocale: string;
    greeting: string;
    placeholder: string;
    sendLabel: string;
    micHint: string;
    starters: string[];
  }
> = {
  en: {
    label: 'English',
    speechLocale: 'en-IN',
    greeting:
      'Hello! I am your AgriAdvise assistant. Ask me anything about crops, soil, fertilizers, irrigation, or pests — by typing or using your microphone.',
    placeholder: 'Ask your farming question in English...',
    sendLabel: 'Send',
    micHint: 'Speak your question',
    starters: [
      'When should I apply urea for wheat?',
      'How do I control leaf spot in tomato?',
      'Best irrigation schedule for soybean in black soil?',
    ],
  },
  mr: {
    label: 'मराठी (Marathi)',
    speechLocale: 'mr-IN',
    greeting:
      'नमस्कार! मी तुमचा AgriAdvise सहाय्यक आहे. पिके, माती, खते, सिंचन किंवा कीड नियंत्रणाबाबत मराठीत टाइप करून किंवा बोलून विचारा.',
    placeholder: 'तुमचा शेतीविषयक प्रश्न मराठीत लिहा...',
    sendLabel: 'पाठवा',
    micHint: 'माइकने बोला',
    starters: [
      'गहू पिकासाठी युरिया केव्हा टाकावा?',
      'टोमॅटोवरील पानावरील डागांवर काय उपाय करावा?',
      'काळ्या जमिनीत सोयाबीनला पाणी व्यवस्थापन कसे करावे?',
    ],
  },
  hi: {
    label: 'हिन्दी (Hindi)',
    speechLocale: 'hi-IN',
    greeting:
      'नमस्ते! मैं आपका AgriAdvise सहायक हूँ। फसल, मिट्टी, उर्वरक, सिंचाई या कीट प्रबंधन के बारे में हिंदी में लिखकर या बोलकर पूछें।',
    placeholder: 'अपना खेती से जुड़ा सवाल हिंदी में लिखें...',
    sendLabel: 'भेजें',
    micHint: 'माइक से बोलें',
    starters: [
      'गेहूँ की फसल में यूरिया कब डालना चाहिए?',
      'टमाटर के पत्तों पर धब्बे का क्या उपाय है?',
      'काली मिट्टी में सोयाबीन की सिंचाई कैसे करें?',
    ],
  },
};

type MinimalSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognitionCtor(): (new () => MinimalSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return typeof ctor === 'function' ? (ctor as new () => MinimalSpeechRecognition) : null;
}

export default function AssistantPage() {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome-en', role: 'assistant', content: LANG_CONFIG.en.greeting },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [region, setRegion] = useState('Maharashtra');
  const [crop, setCrop] = useState('Soybean');
  const [soilType, setSoilType] = useState('Black');

  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [ttsSupported, setTtsSupported] = useState(true);

  const recognitionRef = useRef<MinimalSpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVoiceSupported(getSpeechRecognitionCtor() !== null);
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const speakText = (id: string, text: string, lang: SupportedLanguage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingId === id) {
      stopSpeaking();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_CONFIG[lang].speechLocale;
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  };

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    stopSpeaking();
    setLanguage(newLang);
    setError(null);
    setMessages([
      {
        id: `welcome-${newLang}-${Date.now()}`,
        role: 'assistant',
        content: LANG_CONFIG[newLang].greeting,
      },
    ]);
  };

  const handleToggleMic = () => {
    setError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceSupported(false);
      setError('Voice input (Web Speech API) is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    const recognition = new Ctor();
    recognition.lang = LANG_CONFIG[language].speechLocale;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'aborted') {
        setError(`Microphone error: ${event.error}. Please check microphone permissions.`);
      }
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleSend = async (textOverride?: string) => {
    const messageText = (textOverride ?? input).trim();
    if (!messageText || isLoading) return;

    setError(null);
    setInput('');
    stopSpeaking();

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: messageText,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsLoading(true);

    const res = await sendAssistantMessage({
      language,
      messages: nextHistory
        .filter((m) => !m.id.startsWith('welcome-'))
        .map((m) => ({ role: m.role, content: m.content })),
      context: {
        region: region.trim() || undefined,
        crop: crop === 'NONE' ? undefined : crop,
        soilType: soilType === 'NONE' ? undefined : soilType,
      },
    });

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: res.data.reply,
        topic: res.data.detectedTopic,
        followUpQuestions: res.data.followUpQuestions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      if (autoSpeak && ttsSupported) {
        speakText(assistantMsg.id, assistantMsg.content, language);
      }
    }
    setIsLoading(false);
  };

  const handleClear = () => {
    stopSpeaking();
    setError(null);
    setMessages([
      {
        id: `welcome-${language}-${Date.now()}`,
        role: 'assistant',
        content: LANG_CONFIG[language].greeting,
      },
    ]);
  };

  const cfg = LANG_CONFIG[language];
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Languages className="h-8 w-8 text-primary" />
            Multilingual Voice Assistant
          </h1>
          <p className="text-muted-foreground mt-1">
            Ask farming questions in English, Marathi, or Hindi using text or voice input with spoken replies.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['en', 'mr', 'hi'] as SupportedLanguage[]).map((code) => (
            <Button
              key={code}
              size="sm"
              variant={language === code ? 'default' : 'outline'}
              onClick={() => handleLanguageChange(code)}
            >
              {LANG_CONFIG[code].label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card className="shadow-md h-fit space-y-2">
          <CardHeader>
            <CardTitle className="text-lg">Farm Context</CardTitle>
            <CardDescription>
              Shared with every message for more tailored advice.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Region / District</label>
              <Input
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="e.g., Nashik, Maharashtra"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Crop</label>
              <Select value={crop} onValueChange={setCrop}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not specified</SelectItem>
                  {SUPPORTED_CROPS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Soil Type</label>
              <Select value={soilType} onValueChange={setSoilType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not specified</SelectItem>
                  {SOIL_TYPES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3 bg-background">
              <div>
                <p className="text-sm font-medium">Auto-speak replies</p>
                <p className="text-xs text-muted-foreground">Read answers aloud (TTS)</p>
              </div>
              <Switch
                checked={autoSpeak}
                onCheckedChange={setAutoSpeak}
                disabled={!ttsSupported}
              />
            </div>

            <div className="space-y-2 pt-1">
              <p className="text-xs font-medium text-muted-foreground">Quick Questions</p>
              <div className="flex flex-col gap-2">
                {cfg.starters.map((q, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    className="h-auto whitespace-normal text-left justify-start py-2 text-xs"
                    disabled={isLoading}
                    onClick={() => handleSend(q)}
                  >
                    {q}
                  </Button>
                ))}
              </div>
            </div>

            <Button variant="ghost" size="sm" className="w-full" onClick={handleClear}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear Conversation
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-lg lg:col-span-3 flex flex-col min-h-[580px]">
          <CardHeader className="border-b py-3 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">AgriAdvise Chat ({cfg.label})</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {!voiceSupported && (
                <Badge variant="outline" className="text-xs">
                  Mic unavailable in browser
                </Badge>
              )}
              <Badge variant="secondary">{cfg.speechLocale}</Badge>
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[430px]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="h-8 w-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-lg px-4 py-3 text-sm shadow-sm space-y-2 ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted/70 text-foreground border'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    {msg.role === 'assistant' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {msg.topic && (
                          <Badge variant="outline" className="text-[11px]">
                            {msg.topic}
                          </Badge>
                        )}
                        {ttsSupported && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => speakText(msg.id, msg.content, language)}
                          >
                            {speakingId === msg.id ? (
                              <>
                                <VolumeX className="mr-1 h-3.5 w-3.5" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="mr-1 h-3.5 w-3.5" />
                                Listen
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center shrink-0">
                      <User className="h-4 w-4 text-secondary-foreground" />
                    </div>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground pl-11">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Thinking in {cfg.label}...
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {lastAssistant?.followUpQuestions && lastAssistant.followUpQuestions.length > 0 && !isLoading && (
              <div className="flex flex-wrap gap-2">
                {lastAssistant.followUpQuestions.map((fq, idx) => (
                  <Button
                    key={idx}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto py-1 text-xs"
                    onClick={() => handleSend(fq)}
                  >
                    {fq}
                  </Button>
                ))}
              </div>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Notice</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2 items-end border-t pt-3">
              <Button
                type="button"
                size="icon"
                variant={isListening ? 'destructive' : 'outline'}
                title={cfg.micHint}
                onClick={handleToggleMic}
                className={isListening ? 'animate-pulse shrink-0' : 'shrink-0'}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </Button>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={cfg.placeholder}
                rows={2}
                className="resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              <Button
                type="button"
                disabled={isLoading || !input.trim()}
                onClick={() => handleSend()}
                className="shrink-0"
              >
                <Send className="mr-1.5 h-4 w-4" />
                {cfg.sendLabel}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
