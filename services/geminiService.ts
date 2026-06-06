import { GoogleGenAI, Type, FunctionDeclaration, Content, Part, LiveServerMessage, Modality, Blob } from "@google/genai";
import { Message, ToolData, Attachment } from "../types";

declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}

export interface ChatConfig {
  language: string;
  isTutorMode: boolean;
  isStudent: boolean;
  voiceName?: string;
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const plannerTool: FunctionDeclaration = {
  name: 'create_planner',
  description: 'Create a daily, weekly, or monthly planner schedule.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Title of the planner" },
      type: { type: Type.STRING, enum: ['Daily', 'Weekly', 'Monthly'] },
      schedule: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            time: { type: Type.STRING },
            activity: { type: Type.STRING },
            category: { type: Type.STRING }
          },
          required: ['time', 'activity', 'category']
        }
      },
      theme: { type: Type.STRING, nullable: true }
    },
    required: ['title', 'type', 'schedule']
  }
};

const flashcardsTool: FunctionDeclaration = {
  name: 'create_flashcards',
  description: 'Create a deck of flashcards for studying.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      topic: { type: Type.STRING },
      deck: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            front: { type: Type.STRING, description: "Question or term" },
            back: { type: Type.STRING, description: "Answer or definition" }
          },
          required: ['front', 'back']
        }
      }
    },
    required: ['topic', 'deck']
  }
};

const quizTool: FunctionDeclaration = {
  name: 'create_quiz',
  description: 'Create a quiz with multiple choice questions.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      topic: { type: Type.STRING },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswerIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING }
          },
          required: ['question', 'options', 'correctAnswerIndex', 'explanation']
        }
      }
    },
    required: ['topic', 'questions']
  }
};

const notesTool: FunctionDeclaration = {
  name: 'create_notes',
  description: 'Create structured notes with bullet points.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      content: { type: Type.STRING, description: "Main summary or intro text" },
      bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ['title', 'content']
  }
};

const mindmapTool: FunctionDeclaration = {
  name: 'create_mindmap',
  description: 'Create a hierarchical mind map.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      topic: { type: Type.STRING },
      root: {
        type: Type.OBJECT,
        properties: {
            id: { type: Type.STRING },
            label: { type: Type.STRING },
            children: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.STRING },
                        label: { type: Type.STRING },
                        children: {
                            type: Type.ARRAY,
                            items: { type: Type.OBJECT } // Recursive structure simplified
                        }
                    }
                }
            }
        },
        required: ['id', 'label']
      }
    },
    required: ['topic', 'root']
  }
};

export const startChat = async (history: Message[] = [], language: string = 'English', isTutorMode: boolean = false, isStudent: boolean = true): Promise<string> => {
  if (history.length > 0) {
    return ""; 
  }

  if (isTutorMode) {
    return isStudent 
      ? "Hello student! Prof. Planify here. I'm ready to help you master your subjects. What are we learning today?"
      : "Hello! Prof. Planify here. I'm ready to help you master new concepts and upskill. What topic shall we dive into today?";
  } else {
    return isStudent
      ? "Hello! I'm Planify. I'm here to help you organize your academic life. Shall we start by creating a new planner folder?"
      : "Hello! I'm Planify, your professional productivity assistant. I'm here to help you streamline your workflow. Shall we start by creating a new plan?";
  }
};

export const sendMessageToGemini = async (
  history: Message[], 
  message: string, 
  config: ChatConfig,
  attachment?: Attachment
): Promise<{ text: string; toolData?: ToolData }> => {
  
  try {
    const systemInstruction = `You are Planify, an advanced AI assistant.
    User Profile: ${config.isStudent ? 'Student' : 'Professional'}
    Language: ${config.language}
    Mode: ${config.isTutorMode ? 'Tutor/Professor Mode (Be educational, supportive, explain concepts)' : 'Planner/Assistant Mode (Be efficient, organized)'}
    
    Capabilities:
    1. Create Planners (Daily, Weekly, Monthly)
    2. Create Flashcards for study
    3. Create Quizzes
    4. Create structured Notes
    5. Create Mind Maps
    
    PLANNER CREATION PROTOCOL (Strictly follow this flow when creating a planner):
    1. If the user wants to start or says "Create New Folder", Ask: "Would you like to build a Daily, Weekly, or Monthly planner?"
    2. After they choose, Ask: "What is your main problem or challenge while scheduling your routine?"
    3. Then Ask: "Please tell me your whole schedule. When do you wake up, eat, ${config.isStudent ? 'study' : 'work'}, ${config.isStudent ? 'play' : 'relax'}, sleep, and what are your other engagements?"
    4. ${config.isStudent 
       ? 'Ask: "What subjects do you have, and are there specific chapters for each? You can also upload a PDF or document file (e.g. syllabus)."' 
       : 'Ask: "Do you have specific projects, meetings, or deliverables to include? You can also upload a document."'}
    5. Then Ask: "Which template style would you like? 1. Simple and Plain, 2. Minimal and Professional, 3. Cute and Aesthetic."
    6. Generate: ONLY once you have all this info, call the 'create_planner' tool. Use the style chosen as the 'theme' parameter.
    
    If the user asks to generate any of these, USE THE PROVIDED TOOLS. Do not just describe them.
    When using a tool, also provide a short helpful text response describing what you created.
    `;

    // Convert App History to Gemini Content
    const contents: Content[] = history.map(msg => {
        const parts: Part[] = [];
        // Add existing attachments from history
        if (msg.attachment) {
            parts.push({
                inlineData: {
                    mimeType: msg.attachment.mimeType,
                    data: msg.attachment.data
                }
            });
        }
        // Add text
        if (msg.text) {
            parts.push({ text: msg.text });
        }
        
        return {
            role: msg.sender === 'user' ? 'user' : 'model',
            parts: parts
        };
    });

    // Create current turn parts
    const currentParts: Part[] = [];
    if (attachment) {
        currentParts.push({
            inlineData: {
                mimeType: attachment.mimeType,
                data: attachment.data
            }
        });
    }
    currentParts.push({ text: message });

    // Append current turn
    contents.push({
        role: 'user',
        parts: currentParts
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: contents,
      config: {
        tools: [{
            functionDeclarations: [plannerTool, flashcardsTool, quizTool, notesTool, mindmapTool]
        }],
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    const candidate = response.candidates?.[0];
    const modelText = candidate?.content?.parts?.find(p => p.text)?.text || "";
    
    // Check for function calls
    const functionCall = candidate?.content?.parts?.find(p => p.functionCall)?.functionCall;
    
    let toolData: ToolData | undefined;

    if (functionCall) {
        const args = functionCall.args as any;
        switch (functionCall.name) {
            case 'create_planner':
                toolData = { type: 'planner', data: args };
                break;
            case 'create_flashcards':
                toolData = { type: 'flashcards', data: args };
                break;
            case 'create_quiz':
                toolData = { type: 'quiz', data: args };
                break;
            case 'create_notes':
                toolData = { type: 'notes', data: args };
                break;
            case 'create_mindmap':
                toolData = { type: 'mindmap', data: args };
                break;
        }
    }

    // Fallback text if model only returned a function call
    const finalText = modelText || (toolData ? "Here is what I created for you:" : "I processed that for you.");

    return {
      text: finalText,
      toolData: toolData
    };

  } catch (error: unknown) {
    console.error("Gemini API Error:", error);

    let userMessage = "I'm having trouble connecting right now. Please try again later.";
    if (error instanceof Error) {
      if (error.message.includes('429') || error.message.toLowerCase().includes('rate limit')) {
        userMessage = "I'm receiving too many requests right now. Please wait a moment and try again.";
      } else if (error.message.includes('401') || error.message.includes('403')) {
        userMessage = "There's an authentication issue with the AI service. Please check your API key configuration.";
      } else if (error.message.includes('network') || error.message.includes('fetch')) {
        userMessage = "A network error occurred. Please check your internet connection and try again.";
      }
    }

    return { text: userMessage };
  }
};

// LIVE API HELPERS

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export type LiveCallbacks = {
  onAudioData: (amplitude: number) => void;
  onTranscript: (sender: 'user' | 'bot', text: string) => void;
  onToolData: (toolData: ToolData) => void;
  onClose: () => void;
};

export const connectToLiveSession = async (config: ChatConfig, callbacks: LiveCallbacks) => {
  const systemInstruction = `You are Planify, an advanced AI assistant.
  User Profile: ${config.isStudent ? 'Student' : 'Professional'}
  Preferred Language: ${config.language}
  Mode: ${config.isTutorMode ? 'Tutor Mode' : 'Planner Mode'}
  
  CRITICAL PROTOCOL:
  1. Greet the user and immediately inform them: "Triple tap the screen or swipe with two fingers to end this call."
  2. Speak naturally and concisely.
  3. LANGUAGE DETECTION: You are polyglot. Start in ${config.language}, but if the user speaks a different language, IMMEDIATELY detect it and switch to that language for the rest of the conversation. Do not ask for confirmation.
  4. If asked to create a planner, flashcards, quiz, notes, or mindmap, use the function tools provided.
  `;

  let nextStartTime = 0;
  const inputAudioContext = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 16000});
  const outputAudioContext = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 24000});
  const inputNode = inputAudioContext.createGain();
  const outputNode = outputAudioContext.createGain();
  outputNode.connect(outputAudioContext.destination);
  const sources = new Set<AudioBufferSourceNode>();
  
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (micError) {
    console.error("Microphone access denied or unavailable:", micError);
    throw new Error("Microphone access is required for live sessions. Please grant microphone permission and try again.");
  }
  
  let currentInputTranscription = '';
  let currentOutputTranscription = '';

  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: () => {
        // Stream audio from mic
        const source = inputAudioContext.createMediaStreamSource(stream);
        const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
          const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
          
          // Calculate amplitude for avatar (input side visualization if needed)
           let sum = 0;
           for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
           // const rms = Math.sqrt(sum / inputData.length);
           // We can callback here for user voice visualization, but we mostly care about bot voice

          const pcmBlob = createBlob(inputData);
          sessionPromise.then((session) => {
            session.sendRealtimeInput({ media: pcmBlob });
          }).catch((err) => {
            console.error("Failed to send audio input:", err);
          });
        };
        source.connect(scriptProcessor);
        scriptProcessor.connect(inputAudioContext.destination);
      },
      onmessage: async (message: LiveServerMessage) => {
        // Handle Transcription
        if (message.serverContent?.outputTranscription) {
            const text = message.serverContent.outputTranscription.text;
            currentOutputTranscription += text;
        } else if (message.serverContent?.inputTranscription) {
            const text = message.serverContent.inputTranscription.text;
            currentInputTranscription += text;
        }

        if (message.serverContent?.turnComplete) {
            if (currentInputTranscription.trim()) callbacks.onTranscript('user', currentInputTranscription);
            if (currentOutputTranscription.trim()) callbacks.onTranscript('bot', currentOutputTranscription);
            currentInputTranscription = '';
            currentOutputTranscription = '';
        }

        // Handle Tool Calls
        if (message.toolCall) {
            for (const fc of message.toolCall.functionCalls) {
                let toolData: ToolData | undefined;
                const args = fc.args as any;
                let result = "ok";

                // Map function call to ToolData
                switch (fc.name) {
                    case 'create_planner':
                        toolData = { type: 'planner', data: args };
                        break;
                    case 'create_flashcards':
                        toolData = { type: 'flashcards', data: args };
                        break;
                    case 'create_quiz':
                        toolData = { type: 'quiz', data: args };
                        break;
                    case 'create_notes':
                        toolData = { type: 'notes', data: args };
                        break;
                    case 'create_mindmap':
                        toolData = { type: 'mindmap', data: args };
                        break;
                }

                if (toolData) {
                    callbacks.onToolData(toolData);
                    result = "Displaying tool on screen.";
                }

                sessionPromise.then((session) => {
                    session.sendToolResponse({
                        functionResponses: {
                            id: fc.id,
                            name: fc.name,
                            response: { result: result }
                        }
                    });
                }).catch((err) => {
                    console.error("Failed to send tool response:", err);
                });
            }
        }

        // Handle Audio Output
        const parts = message.serverContent?.modelTurn?.parts;
        const base64EncodedAudioString = parts && parts.length > 0 ? parts[0]?.inlineData?.data : undefined;
        if (base64EncodedAudioString) {
          try {
            nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
            const audioBuffer = await decodeAudioData(
              decode(base64EncodedAudioString),
              outputAudioContext,
              24000,
              1,
            );
            
            // Calculate RMS for avatar animation
            const rawData = audioBuffer.getChannelData(0);
            let sum = 0;
            for(let i=0; i<rawData.length; i++) sum += rawData[i] * rawData[i];
            const rms = Math.sqrt(sum / rawData.length);
            callbacks.onAudioData(rms * 5); // Boost factor

            const source = outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputNode);
            source.addEventListener('ended', () => {
              sources.delete(source);
              callbacks.onAudioData(0); // Reset animation
            });

            source.start(nextStartTime);
            nextStartTime = nextStartTime + audioBuffer.duration;
            sources.add(source);
          } catch (audioError) {
            console.error("Failed to decode or play audio:", audioError);
          }
        }

        // Handle Interruption
        const interrupted = message.serverContent?.interrupted;
        if (interrupted) {
            for (const source of sources.values()) {
                source.stop();
                sources.delete(source);
            }
            nextStartTime = 0;
            currentOutputTranscription = ''; // Clear stale transcription
        }
      },
      onerror: (e) => {
        console.error("Live API Error:", e);
        callbacks.onClose();
      },
      onclose: () => {
        callbacks.onClose();
      }
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName || 'Puck' } }
      },
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      tools: [{ functionDeclarations: [plannerTool, flashcardsTool, quizTool, notesTool, mindmapTool] }],
      systemInstruction: systemInstruction,
    }
  });

  return {
    close: async () => {
       const session = await sessionPromise;
       stream.getTracks().forEach(track => track.stop());
       inputAudioContext.close();
       outputAudioContext.close();
       session.close();
    }
  };
};