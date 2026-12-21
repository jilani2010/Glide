// Glide for Windows. a local input bridge for the two Glide web origins.
// Requires interactive, per-session approval. No service, startup task or remote listener.
using System;
using System.Net;
using System.Net.Sockets;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Security.Principal;

sealed class Glide : Form {
    const string Origin = "https://glide-pc-remote-v84.victoriouspine128.chatgpt.site";
    const string Pages = "https://jilani2010.github.io";
    const int Port = 43473;
    readonly TcpListener server = new TcpListener(IPAddress.Loopback, Port);
    readonly Label state = new Label(), note = new Label();
    readonly Button allow = new Button(), stop = new Button(), website = new Button();
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    readonly Stopwatch clock = Stopwatch.StartNew();
    long seen, started;
    string session;
    Pending pending;
    bool hotkey;
    class Pending {
        public string key;
        public long at;
        public bool accepted;
        public ManualResetEventSlim result = new ManualResetEventSlim(false);
    }

    [STAThread] static void Main() {
        Application.EnableVisualStyles();
        if (new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator)) {
            MessageBox.Show("Start Glide as a regular user. Administrator mode is not supported.", "Glide");
            return;
        }
        Application.Run(new Glide());
    }
    Glide() {
        Text = "Glide for Windows";
        StartPosition = FormStartPosition.CenterScreen;
        AutoScaleMode = AutoScaleMode.Dpi;
        AutoScaleDimensions = new SizeF(96,96);
        ClientSize = new Size(490,320);
        MaximizeBox = false;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        Font = new Font("Segoe UI", 11F);
        BackColor = Color.FromArgb(22,21,31);
        ForeColor = Color.White;
        Label title = new Label();
        title.Text = "Glide    /    PC Remote";
        title.ForeColor = Color.FromArgb(195,172,255);
        title.SetBounds(24,22,430,27);
        state.SetBounds(24,63,444,45);
        state.Font = new Font("Segoe UI", 18F,FontStyle.Bold);
        note.SetBounds(24,119,440,104);
        note.ForeColor = Color.FromArgb(221,217,235);
        Controls.AddRange(new Control[]{title, state, note, allow, stop, website});
        foreach (Button b in new Button[] {allow,stop,website}) {
            b.FlatStyle = FlatStyle.Flat;
            b.BackColor = Color.FromArgb(182,153,255);
            b.ForeColor = Color.FromArgb(25,17,42);
            b.SetBounds(24,245,210,46);
        }
        stop.SetBounds(252,245,210,46);
        stop.BackColor = Color.FromArgb(57,40,55);
        stop.ForeColor = Color.White;
        website.Text = "Open Glide website";
        website.Click += delegate { Process.Start(new ProcessStartInfo(Origin+"/"){UseShellExecute=true}); };
        stop.Click += delegate { if(session==null && pending==null) Close(); else ResetLink(); };
        allow.Text = "Allow control";
        allow.Click += delegate {
            if(pending==null || clock.ElapsedMilliseconds-pending.at>40000){ResetLink();return;}
            session=pending.key;
            seen=started=clock.ElapsedMilliseconds;
            pending.accepted=true;
            pending.result.Set();
            pending=null;
            allow.Visible=false;
            TopMost=false;
            state.Text="Phone controls enabled";
            note.Text="The approved phone can now control your Windows desktop. Stop control here"+(hotkey?" or press Ctrl + Alt + F9":"")+". Use Disconnect in your browser to stop screen sharing too.";
            stop.Text="Stop controls";
        };
        Shown += delegate {
            try {server.Start(8);} catch {
                MessageBox.Show("Glide cannot open its local port. Check whether it is already running.",Text);
                Close();return;
            }
            hotkey=RegisterHotKey(Handle,1,3,0x78);
            ResetLink();
            Thread listener=new Thread(Accept);
            listener.IsBackground=true;
            listener.Start();
            timer.Interval=500;
            timer.Tick += delegate {
                long now=clock.ElapsedMilliseconds;
                if((session!=null && (now-seen>11000 || now-started>3600000)) ||
                    (pending!=null && now-pending.at>40000))ResetLink();
            };
            timer.Start();
        };
        FormClosing += delegate {
            timer.Stop();
            ResetLink();
            if(hotkey)UnregisterHotKey(Handle,1);
            server.Stop();
        };
    }
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hwnd,int id,uint mod,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hwnd,int id);
    protected override void WndProc(ref Message m) {
        if(m.Msg==0x0312 && m.WParam.ToInt32()==1)ResetLink();
        base.WndProc(ref m);
    }
    void ResetLink() {
        if(pending!=null)pending.result.Set();
        pending=null;session=null;
        Desktop.Release();
        state.Text="Ready to pair";
        note.Text="Keep this window open. Pair your phone on the Glide website, then choose Enable controls on your PC. No phone has control right now.";
        website.Visible=true;allow.Visible=false;
        stop.Text="Exit Glide";
        TopMost=false;
    }
    bool Ask(Pending p,string code) {
        if(session!=null || pending!=null)return false;
        pending=p;
        p.at=clock.ElapsedMilliseconds;
        state.Text="Check phone number   "+code;
        note.Text="Only allow if these four digits match your phone. This gives it mouse and keyboard access to your entire desktop for up to one hour. Decline unexpected requests.";
        website.Visible=false;allow.Visible=true;stop.Text="Decline";
        WindowState=FormWindowState.Normal;
        TopMost=true;Activate();stop.Focus();
        return true;
    }
    void Accept() {
        try {
            while(true) {
                TcpClient c=server.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(delegate(object o){Serve((TcpClient)o);},c);
            }
        }catch(SocketException){}catch(ObjectDisposedException){}
    }
    static void Reply(NetworkStream s,string origin,int status) {
        string hdr="HTTP/1.1 "+status+(status==200?" OK":" Rejected")+"\r\nConnection: close\r\nContent-Length: 0\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: "+origin+"\r\nVary: Origin\r\nAccess-Control-Allow-Methods: POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type, X-Glide-Session\r\nAccess-Control-Allow-Private-Network: true\r\nAccess-Control-Max-Age: 300\r\n\r\n";
        byte[] bytes=Encoding.ASCII.GetBytes(hdr);
        s.Write(bytes,0,bytes.Length);
    }
    void Serve(TcpClient c) {
        using(c)try{
            if(!IPAddress.IsLoopback(((IPEndPoint)c.Client.RemoteEndPoint).Address))return;
            c.ReceiveTimeout=2500;c.SendTimeout=2500;c.NoDelay=true;
            NetworkStream s=c.GetStream();
            StringBuilder raw=new StringBuilder();
            while(raw.Length<12288){
                int b=s.ReadByte();
                if(b<0 || b>127)return;
                raw.Append((char)b);
                if(b==10 && raw.Length>=4 && raw.ToString(raw.Length-4,4)=="\r\n\r\n")break;
            }
            if(raw.Length>=12288)return;
            string[] lines=raw.ToString().Split(new string[]{"\r\n"},StringSplitOptions.RemoveEmptyEntries);
            Dictionary<string,string> h=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
            for(int i=1;i<lines.Length;i++){
                int k=lines[i].IndexOf(':');
                if(k<1)return;
                h.Add(lines[i].Substring(0,k),lines[i].Substring(k+1).Trim());
            }
            string origin=h["Origin"];
            if(h["Host"]!="127.0.0.1:"+Port || (origin!=Origin && origin!=Pages) || h.ContainsKey("Transfer-Encoding"))return;
            if(lines[0]=="OPTIONS /glide HTTP/1.1"){Reply(s,origin,200);return;}
            if(lines[0]!="POST /glide HTTP/1.1" || h["Content-Type"]!="application/json")return;
            string key=h["X-Glide-Session"];
            if(!Regex.IsMatch(key,"^[a-f0-9]{64}$"))return;
            key=origin+"/"+key;
            int length;
            if(!int.TryParse(h["Content-Length"],out length) || length<2 || length>32768)return;
            byte[] bytes=new byte[length];
            for(int i=0;i<length;){
                int n=s.Read(bytes,i,length-i);
                if(n==0)return;
                i+=n;
            }
            JavaScriptSerializer json=new JavaScriptSerializer(){MaxJsonLength=32768,RecursionLimit=5};
            InputEvent[] events=json.Deserialize<InputEvent[]>(Encoding.UTF8.GetString(bytes));
            if(events.Length<1||events.Length>24)return;
            InputEvent first=events[0];
            if(first.t=="allow" && events.Length==1 && Regex.IsMatch(first.code,"^[0-9]{4}$")){
                Pending p=new Pending(){key=key};
                bool shown=(bool)Invoke(new Func<bool>(delegate{return Ask(p,first.code);}));
                bool yes=shown && p.result.Wait(42000) && p.accepted;
                Reply(s,origin,yes?200:403);
                return;
            }
            bool ok=(bool)Invoke(new Func<bool>(delegate{
                if(first.t=="stop" && (session==key || (pending!=null && pending.key==key))){
                    ResetLink();return true;
                }
                if(session==null || key!=session)return false;
                seen=clock.ElapsedMilliseconds;
                foreach(InputEvent e in events)Desktop.Apply(e);
                return true;
            }));
            Reply(s,origin,ok?200:403);
        }catch(Exception) { /* Ignore malformed or interrupted local requests. */ }
    }
}

public sealed class InputEvent {
    public string t {get;set;}
    public string code {get;set;}
    public string value {get;set;}
    public int x {get;set;}
    public int y {get;set;}
}
static class Desktop {
    [StructLayout(LayoutKind.Sequential)] struct Mouse { public int x,y; public uint data,flags,time; public UIntPtr extra; }
    [StructLayout(LayoutKind.Sequential)] struct Key { public ushort vk,scan; public uint flags,time; public UIntPtr extra; }
    [StructLayout(LayoutKind.Explicit)] struct Union { [FieldOffset(0)] public Mouse mouse; [FieldOffset(0)] public Key key; }
    [StructLayout(LayoutKind.Sequential)] struct Input { public uint type; public Union body; }
    [DllImport("user32.dll")] static extern uint SendInput(uint n,Input[] inputs,int size);
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x,int y);
    static readonly Dictionary<string,ushort> keys=new Dictionary<string,ushort>{
        {"Enter",13},{"Backspace",8},{"Tab",9},{"Escape",27},{"Space",32},{"Delete",46},
        {"Up",38},{"Down",40},{"Left",37},{"Right",39},{"Home",36},{"End",35},
        {"Play",179},{"Prev",177},{"Next",176},{"Mute",173},{"Louder",175},{"Quieter",174}
    };
    static bool down;
    static int Clamp(int n,int max){return Math.Max(-max,Math.Min(max,n));}
    static void Send(params Input[] items){SendInput((uint)items.Length,items,Marshal.SizeOf(typeof(Input)));}
    static Input K(ushort key,uint flags,bool unicode) {
        Input k=new Input();k.type=1;
        if(unicode)k.body.key.scan=key;else k.body.key.vk=key;
        k.body.key.flags=flags;
        return k;
    }
    static void M(uint flag,int wheel) {
        Input m=new Input();m.body.mouse.flags=flag;m.body.mouse.data=unchecked((uint)wheel);Send(m);
    }
    public static void Release(){if(down)M(4,0);down=false;}
    public static void Apply(InputEvent e) {
        switch(e.t) {
            case "move":
                Point pos=Cursor.Position;
                SetCursorPos(pos.X+Clamp(e.x,1800),pos.Y+Clamp(e.y,1800));break;
            case "point":
                Rectangle r=Screen.PrimaryScreen.Bounds;
                SetCursorPos(Math.Max(0,Math.Min(10000,e.x))*(r.Width-1)/10000,Math.Max(0,Math.Min(10000,e.y))*(r.Height-1)/10000);break;
            case "wheel":M(0x800,Clamp(e.y,10)*120);break;
            case "drag":
                if(e.value=="down"&&!down){M(2,0);down=true;}
                else if(e.value=="up")Release();
                break;
            case "click":
                Release();
                if(e.value=="right"){M(8,0);M(16,0);}
                else if(e.value=="left"){M(2,0);M(4,0);}
                break;
            case "key":
                ushort vk;
                if(e.value!=null&&keys.TryGetValue(e.value,out vk)){
                    uint ext=(vk>=35?1U:0U);
                    Send(K(vk,ext,false),K(vk,ext|2U,false));
                }
                break;
            case "text":
                if(String.IsNullOrEmpty(e.value)||e.value.Length>512)return;
                List<Input> chars=new List<Input>();
                foreach(char ch in e.value){
                    if(ch=='\n'){chars.Add(K(13,0,false));chars.Add(K(13,2,false));}
                    else if(!Char.IsControl(ch)){chars.Add(K(ch,4,true));chars.Add(K(ch,6,true));}
                }
                if(chars.Count>0)Send(chars.ToArray());
                break;
        }
    }
}
