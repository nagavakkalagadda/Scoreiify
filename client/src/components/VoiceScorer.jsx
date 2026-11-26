import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, AlertCircle } from 'lucide-react';

export default function VoiceScorer({ onVoiceCommand, isScoringAllowed }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [recognition, setRecognition] = useState(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onresult = (event) => {
      const speech = event.results[0][0].transcript.toLowerCase().trim();
      setTranscript(speech);
      handleVoiceParse(speech);
    };

    rec.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
      setStatusMessage(`Voice error: ${event.error}`);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    setRecognition(rec);
  }, []);

  const handleVoiceParse = (phrase) => {
    setStatusMessage(`Recognized: "${phrase}"`);

    // Accurate command mapping
    if (phrase.includes('zero') || phrase.includes('dot')) {
      onVoiceCommand({ runsBat: 0, extraType: 'NONE' });
    } else if (phrase.includes('one run') || phrase === 'one' || phrase.includes('single')) {
      onVoiceCommand({ runsBat: 1, extraType: 'NONE' });
    } else if (phrase.includes('two') || phrase.includes('double')) {
      onVoiceCommand({ runsBat: 2, extraType: 'NONE' });
    } else if (phrase.includes('three')) {
      onVoiceCommand({ runsBat: 3, extraType: 'NONE' });
    } else if (phrase.includes('four') || phrase.includes('boundary')) {
      onVoiceCommand({ runsBat: 4, extraType: 'NONE' });
    } else if (phrase.includes('six') || phrase.includes('maximum')) {
      onVoiceCommand({ runsBat: 6, extraType: 'NONE' });
    } else if (phrase.includes('wide')) {
      onVoiceCommand({ runsBat: 0, extraType: 'WIDE', runsExtras: 1 });
    } else if (phrase.includes('no ball')) {
      onVoiceCommand({ runsBat: 0, extraType: 'NO_BALL', runsExtras: 1 });
    } else if (phrase.includes('wicket') || phrase.includes('out')) {
      // Require confirmation for critical action
      if (window.confirm(`Voice command detected: WICKET ("${phrase}"). Confirm to record wicket?`)) {
        onVoiceCommand({ isWicket: true, wicketType: 'BOWLED' });
      }
    } else if (phrase.includes('undo')) {
      if (window.confirm('Voice command detected: UNDO LAST BALL. Confirm?')) {
        onVoiceCommand({ isUndo: true });
      }
    } else {
      setStatusMessage(`Unrecognized command: "${phrase}". Try "Add one run", "Four", "Six", or "Wide".`);
    }
  };

  const toggleListening = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      setStatusMessage('Listening for cricket scoring command...');
      recognition.start();
      setIsListening(true);
    }
  };

  if (!supported) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-500 p-2 bg-black/20 rounded-lg">
        <MicOff size={14} />
        <span>Voice scoring not supported on this browser (use Chrome or Edge).</span>
      </div>
    );
  }

  return (
    <div className="p-3 bg-black/30 border border-white/10 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleListening}
          className={`p-3 rounded-full flex items-center justify-center transition-all ${
            isListening
              ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/50'
              : 'bg-[#00D68F]/20 hover:bg-[#00D68F]/30 text-[#00D68F] border border-[#00D68F]/30'
          }`}
          title="Toggle Voice-Assisted Scoring"
        >
          {isListening ? <Mic size={18} /> : <Mic size={18} />}
        </button>
        <div>
          <span className="text-xs font-bold text-white block">
            {isListening ? '🎙️ Listening... (Say "Four", "Six", "Wide", etc.)' : 'Voice-Assisted Scoring'}
          </span>
          <span className="text-[11px] text-gray-400">
            {statusMessage || 'Click microphone and speak cricket delivery command.'}
          </span>
        </div>
      </div>

      {transcript && (
        <div className="text-xs bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-[#00D68F] font-mono">
          "{transcript}"
        </div>
      )}
    </div>
  );
}
