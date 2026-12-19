# Mutes only the sound of the programs started by one process, like its slider in the Windows volume mixer. For test/hear.mjs.
param([int]$Parent)
$code = @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices;
[ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class Mmde {}
[ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IEn { int EnumAudioEndpoints(int f,int m,out ICol c); }
[ComImport,Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface ICol { int GetCount(out int n); int Item(int i,out IDv d); }
[ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IDv { int Activate(ref Guid i,int c,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)] out object o); }
[ComImport,Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IMan { int a(IntPtr g,int f,out IntPtr o); int b(IntPtr g,int f,out IntPtr o); int GetSessionEnumerator(out ISes e); }
[ComImport,Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface ISes { int GetCount(out int n); int GetSession(int i,[MarshalAs(UnmanagedType.IUnknown)] out object o); }
[ComImport,Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface ICtl { int c1(out int s); int c2(out IntPtr s); int c3(IntPtr s,IntPtr g); int c4(out IntPtr s); int c5(IntPtr s,IntPtr g); int c6(out Guid g); int c7(IntPtr g,IntPtr h); int c8(IntPtr n); int c9(IntPtr n); int d1(out IntPtr s); int d2(out IntPtr s); int GetProcessId(out uint p); }
[ComImport,Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface ISim { int SetMasterVolume(float f,IntPtr g); int GetMasterVolume(out float f); int SetMute(int m,IntPtr g); int GetMute(out int m); }
public static class Hush { public static int Do(List<int> ids){ int done=0; ICol c; ((IEn)new Mmde()).EnumAudioEndpoints(0,1,out c); int n; c.GetCount(out n); for(int i=0;i<n;i++){ IDv d; c.Item(i,out d); object o; var g=typeof(IMan).GUID; d.Activate(ref g,23,IntPtr.Zero,out o); ISes s; ((IMan)o).GetSessionEnumerator(out s); int k; s.GetCount(out k); for(int j=0;j<k;j++){ object x; s.GetSession(j,out x); uint p; ((ICtl)x).GetProcessId(out p); if(ids.Contains((int)p)){ int m; ((ISim)x).SetMute(1,IntPtr.Zero); ((ISim)x).GetMute(out m); done+=m; } } } return done; } }
'@
Add-Type $code
$all = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId; $ids = New-Object 'System.Collections.Generic.List[int]'; $ids.Add($Parent)
for ($i = 0; $i -lt $ids.Count; $i++) { foreach ($p in $all) { if ($p.ParentProcessId -eq $ids[$i] -and -not $ids.Contains([int]$p.ProcessId)) { $ids.Add([int]$p.ProcessId) } } }
[Hush]::Do($ids)
