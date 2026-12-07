import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';


type SpeechRecognitionType = any;
type SpeechRecognitionEventType = any;

@Injectable({
  providedIn: 'root'
})
export class VoiceService {
  private recognition: SpeechRecognitionType | null = null;

  
  private voices: SpeechSynthesisVoice[] = [];

  
  private _listening = new BehaviorSubject<boolean>(false);
  listening$ = this._listening.asObservable();

  
  private _recognizedInterim = new Subject<string>();
  recognizedInterim$ = this._recognizedInterim.asObservable();

 
  private _recognizedText = new Subject<string>();
  recognizedText$ = this._recognizedText.asObservable();

 
  private lastTranscript: string = '';

  constructor() {
    const w = window as any;
    const SpeechRecognitionCtor =
      w.SpeechRecognition || w.webkitSpeechRecognition;

   
    if (!SpeechRecognitionCtor) {
      console.warn('SpeechRecognition not supported in this browser.');
    } else {
      this.recognition = new SpeechRecognitionCtor();
      this.recognition.lang = 'en-US';
      this.recognition.continuous = false;
     
      this.recognition.interimResults = true;

      this.recognition.onstart = () => {
        this.lastTranscript = '';
        this._listening.next(true);
      };

      this.recognition.onend = () => {
        this._listening.next(false);
       
        const final = this.lastTranscript.trim();
        if (final) {
          this._recognizedText.next(final);
        }
       
        this._recognizedInterim.next('');
        this.lastTranscript = '';
      };

      this.recognition.onerror = (ev: any) => {
        console.error('Speech recognition error:', ev);
        this._listening.next(false);
        this.lastTranscript = '';
        // clear interim
        this._recognizedInterim.next('');
      };

      this.recognition.onresult = (event: SpeechRecognitionEventType) => {
        try {
          
          const result = event.results[0];
          const transcript = result[0].transcript as string;
          const isFinal = result.isFinal === true || result[0].final === true;

          if (!isFinal) {
          
            this.lastTranscript = transcript || '';
            this._recognizedInterim.next(this.lastTranscript);
          } else {
           
            this.lastTranscript = transcript || '';
         
            this._recognizedInterim.next(this.lastTranscript);
          }
        } catch (e) {
          console.error('Error reading recognition result:', e);
        }
      };
    }

   
    if ('speechSynthesis' in window) {
      const loadVoices = () => {
      
        this.voices = window.speechSynthesis.getVoices();
        console.log('[voice] all available voices:', this.voices);
      };

      loadVoices();

      
      window.speechSynthesis.onvoiceschanged = () => {
        loadVoices();
      };
    } else {
      console.warn('speechSynthesis not supported in this browser.');
    }
  }


  startListening(): void {
    if (!this.recognition) {
      console.warn('Cannot start listening: recognition is not available.');
      return;
    }

    this._listening.next(true);

    try {
      // reset any prior interim
      this._recognizedInterim.next('');
      this.recognition.start();
    } catch (err) {
      console.error('Error starting recognition:', err);
      this._listening.next(false);
    }
  }


  stopListening(): void {
    if (!this.recognition) {
      return;
    }

    this._listening.next(false);

    try {
      this.recognition.stop();
    } catch (err) {
      console.error('Error stopping recognition:', err);
    }
  }

  
  private getFriendlyFemaleVoice(): SpeechSynthesisVoice | null {
    if (!this.voices || this.voices.length === 0) {
      return null;
    }

   
    const preferredNames = [
      'Google UK English Female', // chrome
      'Microsoft Zira',           // Windows
      'Microsoft Zira Desktop',
      'Microsoft Jenny',
      'Samantha',                 // macOS
      'Karen',
      'Serena',
      'Tessa'
    ];

    for (const name of preferredNames) {
      const v = this.voices.find(voice =>
        voice.name && voice.name.toLowerCase().includes(name.toLowerCase())
      );
      if (v) return v;
    }

    const femaleLike = this.voices.find(v =>
      /female|woman|zira|jenny|susan|emma|olivia|linda|mary|samantha|karen|serena|tessa/i.test(
        v.name || ''
      )
    );
    if (femaleLike) return femaleLike;

   
    const english = this.voices.find(v => v.lang && v.lang.startsWith('en'));
    return english || this.voices[0] || null;
  }

  /**
   * Text-to-speech for Medi's reply.
   * Returns a Promise that resolves when speech ends.
   */
  speak(text: string): Promise<void> {
    return new Promise(resolve => {
      if (!('speechSynthesis' in window)) {
        console.warn('speechSynthesis not supported in this browser.');
        return resolve();
      }

      const utterance = new SpeechSynthesisUtterance(text);

     
      const voice = this.getFriendlyFemaleVoice();
      if (voice) {
        utterance.voice = voice;
        console.log('[voice] using voice:', voice.name, voice.lang);
      } else {
        console.log('[voice] no preferred voice found, using default');
      }

      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      utterance.pitch = 1.1;
      utterance.volume = 1.0;

      utterance.onend = () => {
        resolve();
      };
      utterance.onerror = () => {
       
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }
}
