param([int]$Target)
$ErrorActionPreference = 'Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class TestWindow {
  public delegate bool Visitor(IntPtr w, IntPtr extra);
  [DllImport("user32.dll")] public static extern bool EnumWindows(Visitor callback, IntPtr extra);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
  [DllImport("user32.dll")] static extern bool GetWindowDisplayAffinity(IntPtr w, out uint affinity);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr w, StringBuilder s, int size);
  [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr w, StringBuilder s, int size);
  public static void Read(uint target) {
    EnumWindows(delegate(IntPtr w, IntPtr extra) {
      uint pid, value;
      GetWindowThreadProcessId(w, out pid);
      if (pid != target) return true;
      var title = new StringBuilder(256);
      GetWindowText(w, title, title.Capacity);
      var cls = new StringBuilder(128);
      GetClassName(w,cls,cls.Capacity);
      bool ok = GetWindowDisplayAffinity(w, out value);
      Console.Error.WriteLine(cls.ToString()+" "+ok+" "+value+" "+title.ToString().Contains("Yapyard"));
      if (title.ToString().Contains("Yapyard") && ok)
        Console.WriteLine(value);
      return true;
    }, IntPtr.Zero);
  }
}
'@
[TestWindow]::Read($Target)
