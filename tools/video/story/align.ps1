# Find when each word of the script is said in a voice recording (Windows' own speech recognizer, no download).
#   powershell -File tools/video/story/align.ps1 <job.json> <out-words.json>
# job.json: [{ "line": 0, "wav": "C:/.../line0.wav", "at": 0.0, "text": "the words as said" }, ...]
# Each wav holds one script line (16 kHz mono); the recognizer is held to exactly that line's words (forced alignment),
# and a free dictation pass is printed beside it so a changed word shows up.
# Out: [{ "w": "word", "t": seconds in the whole recording, "line": n }, ...]  (the list edit.js takes with --words)
param([string]$job, [string]$out)
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System; using System.Collections.Generic; using System.Globalization; using System.Speech.Recognition;
public static class Align {
  static SpeechRecognitionEngine Eng() { return new SpeechRecognitionEngine(new CultureInfo("en-GB")); }
  public static string Hear(string wav) {
    using (var e = Eng()) { e.LoadGrammar(new DictationGrammar()); e.SetInputToWaveFile(wav);
      var s = new List<string>(); try { RecognitionResult r; while ((r = e.Recognize()) != null) s.Add(r.Text); } catch (InvalidOperationException) { } return string.Join(" / ", s); }
  }
  public static double[] Fit(string wav, string text, out double conf) {
    using (var e = Eng()) {
      e.LoadGrammar(new Grammar(new GrammarBuilder(text))); e.SetInputToWaveFile(wav);
      e.InitialSilenceTimeout = TimeSpan.FromSeconds(5); e.EndSilenceTimeout = TimeSpan.FromSeconds(1.5); e.EndSilenceTimeoutAmbiguous = TimeSpan.FromSeconds(1.5);
      var r = e.Recognize(); conf = r == null ? -1 : r.Confidence; if (r == null) return null;
      var t = new double[r.Words.Count];
      for (int i = 0; i < t.Length; i++) t[i] = r.GetAudioForWordRange(r.Words[i], r.Words[i]).AudioPosition.TotalSeconds;
      return t;
    }
  }
}
'@
$items = Get-Content $job -Raw | ConvertFrom-Json
$words = @()
foreach ($it in $items) {
  $text = ($it.text -replace "[^A-Za-z0-9' ]", ' ' -replace '\s+', ' ').Trim()
  $heard = [Align]::Hear($it.wav)
  $conf = 0.0; $t = [Align]::Fit($it.wav, $text, [ref]$conf)
  $ws = $text.Split(' ')
  if ($t -eq $null -or $t.Length -ne $ws.Length) { Write-Host "line $($it.line + 1): NOT MATCHED. heard: $heard"; continue }
  Write-Host ("line {0}: matched (confidence {1:N2}). heard: {2}" -f ($it.line + 1), $conf, $heard)
  for ($i = 0; $i -lt $ws.Length; $i++) { $words += [pscustomobject]@{ w = $ws[$i]; t = [math]::Round($it.at + $t[$i], 3); line = $it.line } }
}
$words | ConvertTo-Json | Set-Content -Encoding utf8 $out
Write-Host "words: $($words.Count) -> $out"
