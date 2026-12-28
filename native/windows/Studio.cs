using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;

static class Studio {
    [STAThread] static void Main(){
        ApplicationConfiguration.Initialize();
        var window = new Form {Text="Infinite Canvas", Width=1440, Height=920};
        var web = new WebView2 {Dock=DockStyle.Fill};
        web.CreationProperties = new CoreWebView2CreationProperties {
            UserDataFolder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"InfiniteCanvas")
        };
        window.Controls.Add(web);
        web.Source=new Uri(Path.Combine(AppContext.BaseDirectory,"index.html"));
        Application.Run(window);
    }
}
