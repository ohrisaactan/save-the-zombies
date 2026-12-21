# A stand-in voice (Windows text to speech) so the draft Short can be timed before the real voice arrives.
#   powershell -File tools/video/story/tts.ps1      -> videos/story-scratch.wav and videos/story-scratch-words.json
param([string]$Lines = "$PSScriptRoot\lines.txt", [string]$Out = "$PSScriptRoot\..\..\..\videos\story-scratch", [int]$Rate = 3)
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System; using System.Collections.Generic; using System.Speech.Synthesis; using System.Speech.AudioFormat;
public static class Scratch {
  public static string Run(string[] lines, string wav, int rate) {
    var s = new SpeechSynthesizer(); s.SelectVoice("Microsoft Zira Desktop"); s.Rate = rate;
    var sb = new System.Text.StringBuilder("[");
    int line = 0;
    s.SpeakProgress += (o, e) => sb.AppendFormat("{{\"w\":\"{0}\",\"t\":{1},\"line\":{2}}},", e.Text.Replace("\"", ""), e.AudioPosition.TotalSeconds.ToString(System.Globalization.CultureInfo.InvariantCulture), line);
    s.BookmarkReached += (o, e) => { line = int.Parse(e.Bookmark.Substring(1)); };
    s.SetOutputToWaveFile(wav, new SpeechAudioFormatInfo(16000, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
    var pb = new PromptBuilder();
    pb.AppendBreak(TimeSpan.FromMilliseconds(500));
    for (int i = 0; i < lines.Length; i++) {
      pb.AppendBookmark("L" + i);
      var parts = lines[i].Split(new[] { "..." }, StringSplitOptions.None);
      for (int k = 0; k < parts.Length; k++) { pb.AppendText(parts[k]); if (k < parts.Length - 1) pb.AppendBreak(TimeSpan.FromMilliseconds(350)); }
      pb.AppendBreak(TimeSpan.FromMilliseconds(550));
    }
    s.Speak(pb); s.Dispose();
    return sb.ToString().TrimEnd(',') + "]";
  }
}
'@
$json = [Scratch]::Run([string[]](Get-Content $Lines), (Resolve-Path -LiteralPath (Split-Path $Out)).Path + '\' + (Split-Path $Out -Leaf) + '.wav', $Rate)
[IO.File]::WriteAllText((Resolve-Path -LiteralPath (Split-Path $Out)).Path + '\' + (Split-Path $Out -Leaf) + '-words.json', $json)
"done"
