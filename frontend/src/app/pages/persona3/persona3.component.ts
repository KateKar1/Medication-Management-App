import { Component, OnInit, OnDestroy, NgZone } from '@angular/core';
import { ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { VoiceService } from '../voice.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

type SofiaAction = 'none' | 'confirm_intake' | 'postpone' | 'emergency_alert';

interface SofiaResponse {
  reply: string;
  nextState: string;
  action: SofiaAction;
  postponeMinutes?: number;
}

interface ChatMessage {
  from: 'user' | 'medi';
  text: string;
  /** whether this message is still partial (interim / speaking) */
  partial?: boolean;
 
  ts?: number;
}

@Component({
  selector: 'app-persona3',
  templateUrl: './persona3.component.html',
  styleUrls: ['./persona3.component.scss']
})
export class Persona3Component implements OnInit, OnDestroy {
  nextDoseTime = '08:00';
  nextDoseLabel = 'Antibiotic syrup';
  medicineName = 'Amoxicillin';
  medicineAmount = '10 ml with breakfast';

  listening = false;

  // debug / feedback
  lastHeard: string | null = null;
  lastReply: string | null = null;

  // conversation bubbles
  messages: ChatMessage[] = [];

  // LLM state machine
  conversationState: string = 'REMINDER';
  lastAction: SofiaAction = 'none';
  lastPostponeMinutes: number | null = null;

  samplePhrases: string[] = [
    'When is my next medicine?',
    'Did I take my syrup?',
    'Remind me in 10 minutes',
    'What do I take tonight?'
  ];

  private subs = new Subscription();


  private partialUserIndex: number | null = null;
  private partialMediIndex: number | null = null;

  constructor(
    private voice: VoiceService,
    private http: HttpClient,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    
    this.subs.add(
      this.voice.listening$.subscribe(v => (this.listening = v))
    );

    
    this.subs.add(
      this.voice.recognizedInterim$.subscribe(interim => {
        if (interim && interim.trim().length) {
          const now = Date.now();
          if (this.partialUserIndex !== null && this.messages[this.partialUserIndex]) {
            this.messages[this.partialUserIndex].text = interim;
            this.messages[this.partialUserIndex].partial = true;
            this.messages[this.partialUserIndex].ts = now;
          } else {
            const idx = this.messages.push({
              from: 'user',
              text: interim,
              partial: true,
              ts: now
            }) - 1;
            this.partialUserIndex = idx;
          }
          
          this.cdr.detectChanges();
        } else {
         
        }
      })
    );

   
    this.subs.add(
      this.voice.recognizedText$.subscribe(phrase => {
        this.lastHeard = phrase;

        const now = Date.now();
        if (this.partialUserIndex !== null && this.messages[this.partialUserIndex]) {
          this.messages[this.partialUserIndex].text = phrase;
          this.messages[this.partialUserIndex].partial = false;
          this.messages[this.partialUserIndex].ts = now;
          this.partialUserIndex = null;
        } else {
          this.messages.push({
            from: 'user',
            text: phrase,
            partial: false,
            ts: now
          });
        }

       
        this.cdr.detectChanges();

        
        this.askLLM(phrase);
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  toggleListening(): void {
    if (this.listening) {
      this.voice.stopListening();
    } else {
      this.voice.startListening();
    }
  }

  // === LLM call using state machine response ===
  private askLLM(phrase: string): void {
    this.lastReply = null;

    this.http
      .post<SofiaResponse>(`${environment.host}/api/v1/sofia-chat`, {
        message: phrase,
        state: this.conversationState
      })
      .subscribe({
        next: res => {
          const reply = (res.reply || '').trim();

         
          this.conversationState = res.nextState || this.conversationState;
          this.lastAction = res.action || 'none';
          this.lastPostponeMinutes =
            typeof res.postponeMinutes === 'number'
              ? res.postponeMinutes
              : null;

          this.lastReply = reply;

          if (reply) {
            
            const now = Date.now();
            if (this.partialMediIndex !== null && this.messages[this.partialMediIndex]) {
              this.messages[this.partialMediIndex].text = reply;
              this.messages[this.partialMediIndex].partial = true;
              this.messages[this.partialMediIndex].ts = now;
            } else {
              const idx = this.messages.push({
                from: 'medi',
                text: reply,
                partial: true,
                ts: now
              }) - 1;
              this.partialMediIndex = idx;
            }

            
            this.cdr.detectChanges();

           
            this.voice.speak(reply).then(() => {
             
              this.ngZone.run(() => {
                if (this.partialMediIndex !== null && this.messages[this.partialMediIndex]) {
                  this.messages[this.partialMediIndex].partial = false;
                  this.messages[this.partialMediIndex].ts = Date.now();
                }
                this.partialMediIndex = null;
               
                this.cdr.detectChanges();
              });
            });
          }

         
          if (res.action === 'confirm_intake') {
            console.log('Dose confirmed as taken');
          } else if (res.action === 'postpone') {
            console.log(
              'Postpone requested for minutes:',
              this.lastPostponeMinutes
            );
          } else if (res.action === 'emergency_alert') {
            console.log('Emergency alert should be triggered for parents');
          }
        },
        error: err => {
          console.error(err);
          const msg =
            'Sorry, something went wrong. Please ask a parent for help.';
          this.lastReply = msg;

         
          const now = Date.now();
          const idx = this.messages.push({
            from: 'medi',
            text: msg,
            partial: true,
            ts: now
          }) - 1;
          this.partialMediIndex = idx;
          this.cdr.detectChanges();

          this.voice.speak(msg).then(() => {
            this.ngZone.run(() => {
              if (this.partialMediIndex !== null && this.messages[this.partialMediIndex]) {
                this.messages[this.partialMediIndex].partial = false;
                this.messages[this.partialMediIndex].ts = Date.now();
              }
              this.partialMediIndex = null;
              this.cdr.detectChanges();
            });
          });
        }
      });
  }
}
