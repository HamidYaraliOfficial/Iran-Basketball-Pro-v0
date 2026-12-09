.class public Lcom/hamidyarali/iranbasketballpro/MainActivity;
.super Landroid/app/Activity;
.source "MainActivity.java"


# annotations
.annotation system Ldalvik/annotation/MemberClasses;
    value = {
        Lcom/hamidyarali/iranbasketballpro/MainActivity$AssetClient;
    }
.end annotation


# static fields
.field private static final HOME:Ljava/lang/String; = "https://appassets.androidplatform.net/index.html"

.field private static final HOST:Ljava/lang/String; = "appassets.androidplatform.net"


# instance fields
.field private web:Landroid/webkit/WebView;


# direct methods
.method public constructor <init>()V
    .locals 0

    .prologue
    .line 27
    invoke-direct {p0}, Landroid/app/Activity;-><init>()V

    return-void
.end method

.method static synthetic access$100(ILjava/lang/String;)Landroid/webkit/WebResourceResponse;
    .locals 1

    .prologue
    .line 27
    invoke-static {p0, p1}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->empty(ILjava/lang/String;)Landroid/webkit/WebResourceResponse;

    move-result-object v0

    return-object v0
.end method

.method static synthetic access$200(Ljava/lang/String;)Ljava/lang/String;
    .locals 1

    .prologue
    .line 27
    invoke-static {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->mimeOf(Ljava/lang/String;)Ljava/lang/String;

    move-result-object v0

    return-object v0
.end method

.method private static empty(ILjava/lang/String;)Landroid/webkit/WebResourceResponse;
    .locals 7

    .prologue
    .line 94
    new-instance v0, Landroid/webkit/WebResourceResponse;

    const-string v1, "text/plain"

    const-string v2, "utf-8"

    new-instance v5, Ljava/util/HashMap;

    invoke-direct {v5}, Ljava/util/HashMap;-><init>()V

    new-instance v6, Ljava/io/ByteArrayInputStream;

    const/4 v3, 0x0

    new-array v3, v3, [B

    invoke-direct {v6, v3}, Ljava/io/ByteArrayInputStream;-><init>([B)V

    move v3, p0

    move-object v4, p1

    invoke-direct/range {v0 .. v6}, Landroid/webkit/WebResourceResponse;-><init>(Ljava/lang/String;Ljava/lang/String;ILjava/lang/String;Ljava/util/Map;Ljava/io/InputStream;)V

    return-object v0
.end method

.method private hideSystemUi()V
    .locals 2

    .prologue
    .line 115
    invoke-virtual {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    invoke-virtual {v0}, Landroid/view/Window;->getDecorView()Landroid/view/View;

    move-result-object v0

    const/16 v1, 0x1706

    invoke-virtual {v0, v1}, Landroid/view/View;->setSystemUiVisibility(I)V

    .line 118
    return-void
.end method

.method private static mimeOf(Ljava/lang/String;)Ljava/lang/String;
    .locals 2

    .prologue
    .line 98
    invoke-virtual {p0}, Ljava/lang/String;->toLowerCase()Ljava/lang/String;

    move-result-object v0

    .line 99
    const-string v1, ".html"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-nez v1, :cond_0

    const-string v1, ".htm"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_1

    :cond_0
    const-string v0, "text/html"

    .line 111
    :goto_0
    return-object v0

    .line 100
    :cond_1
    const-string v1, ".js"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-nez v1, :cond_2

    const-string v1, ".mjs"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_3

    :cond_2
    const-string v0, "text/javascript"

    goto :goto_0

    .line 101
    :cond_3
    const-string v1, ".css"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_4

    const-string v0, "text/css"

    goto :goto_0

    .line 102
    :cond_4
    const-string v1, ".json"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_5

    const-string v0, "application/json"

    goto :goto_0

    .line 103
    :cond_5
    const-string v1, ".svg"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_6

    const-string v0, "image/svg+xml"

    goto :goto_0

    .line 104
    :cond_6
    const-string v1, ".png"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_7

    const-string v0, "image/png"

    goto :goto_0

    .line 105
    :cond_7
    const-string v1, ".jpg"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-nez v1, :cond_8

    const-string v1, ".jpeg"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_9

    :cond_8
    const-string v0, "image/jpeg"

    goto :goto_0

    .line 106
    :cond_9
    const-string v1, ".webp"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_a

    const-string v0, "image/webp"

    goto :goto_0

    .line 107
    :cond_a
    const-string v1, ".woff2"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_b

    const-string v0, "font/woff2"

    goto :goto_0

    .line 108
    :cond_b
    const-string v1, ".woff"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_c

    const-string v0, "font/woff"

    goto :goto_0

    .line 109
    :cond_c
    const-string v1, ".ttf"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v1

    if-eqz v1, :cond_d

    const-string v0, "font/ttf"

    goto :goto_0

    .line 110
    :cond_d
    const-string v1, ".txt"

    invoke-virtual {v0, v1}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z

    move-result v0

    if-eqz v0, :cond_e

    const-string v0, "text/plain"

    goto/16 :goto_0

    .line 111
    :cond_e
    const-string v0, "application/octet-stream"

    goto/16 :goto_0
.end method


# virtual methods
.method public onBackPressed()V
    .locals 3

    .prologue
    .line 128
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    if-nez v0, :cond_0

    invoke-virtual {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->finish()V

    .line 137
    :goto_0
    return-void

    .line 130
    :cond_0
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    const-string v1, "(function(){try{return window.__ic&&window.__ic.back?window.__ic.back():\'exit\'}catch(e){return \'exit\'}})()"

    new-instance v2, Lcom/hamidyarali/iranbasketballpro/MainActivity$1;

    invoke-direct {v2, p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity$1;-><init>(Lcom/hamidyarali/iranbasketballpro/MainActivity;)V

    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    goto :goto_0
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 5

    .prologue
    const/16 v1, 0x400

    const/4 v4, 0x1

    const/4 v3, 0x0

    .line 34
    invoke-super {p0, p1}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V

    .line 35
    invoke-virtual {p0, v4}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->requestWindowFeature(I)Z

    .line 36
    invoke-virtual {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    invoke-virtual {v0, v1, v1}, Landroid/view/Window;->setFlags(II)V

    .line 37
    invoke-virtual {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    const/16 v1, 0x80

    invoke-virtual {v0, v1}, Landroid/view/Window;->addFlags(I)V

    .line 38
    sget v0, Landroid/os/Build$VERSION;->SDK_INT:I

    const/16 v1, 0x1c

    if-lt v0, v1, :cond_0

    .line 40
    :try_start_0
    invoke-virtual {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v0

    invoke-virtual {v0}, Landroid/view/Window;->getAttributes()Landroid/view/WindowManager$LayoutParams;

    move-result-object v0

    .line 41
    invoke-virtual {v0}, Ljava/lang/Object;->getClass()Ljava/lang/Class;

    move-result-object v1

    const-string v2, "layoutInDisplayCutoutMode"

    invoke-virtual {v1, v2}, Ljava/lang/Class;->getField(Ljava/lang/String;)Ljava/lang/reflect/Field;

    move-result-object v1

    const/4 v2, 0x1

    invoke-virtual {v1, v0, v2}, Ljava/lang/reflect/Field;->setInt(Ljava/lang/Object;I)V

    .line 42
    invoke-virtual {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->getWindow()Landroid/view/Window;

    move-result-object v1

    invoke-virtual {v1, v0}, Landroid/view/Window;->setAttributes(Landroid/view/WindowManager$LayoutParams;)V
    :try_end_0
    .catch Ljava/lang/Throwable; {:try_start_0 .. :try_end_0} :catch_0

    .line 45
    :cond_0
    :goto_0
    new-instance v0, Landroid/webkit/WebView;

    invoke-direct {v0, p0}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V

    iput-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    .line 46
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    const v1, -0xf5f5f3

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setBackgroundColor(I)V

    .line 47
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    const/4 v1, 0x2

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setOverScrollMode(I)V

    .line 48
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0, v3}, Landroid/webkit/WebView;->setLongClickable(Z)V

    .line 49
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0, v3}, Landroid/webkit/WebView;->setHapticFeedbackEnabled(Z)V

    .line 50
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;

    move-result-object v0

    .line 51
    invoke-virtual {v0, v4}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V

    .line 52
    invoke-virtual {v0, v4}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V

    .line 53
    invoke-virtual {v0, v3}, Landroid/webkit/WebSettings;->setMediaPlaybackRequiresUserGesture(Z)V

    .line 54
    invoke-virtual {v0, v3}, Landroid/webkit/WebSettings;->setAllowFileAccess(Z)V

    .line 55
    invoke-virtual {v0, v3}, Landroid/webkit/WebSettings;->setAllowContentAccess(Z)V

    .line 56
    invoke-virtual {v0, v3}, Landroid/webkit/WebSettings;->setSupportZoom(Z)V

    .line 57
    invoke-virtual {v0, v3}, Landroid/webkit/WebSettings;->setBuiltInZoomControls(Z)V

    .line 58
    invoke-virtual {v0, v4}, Landroid/webkit/WebSettings;->setMixedContentMode(I)V

    .line 59
    const/4 v1, -0x1

    invoke-virtual {v0, v1}, Landroid/webkit/WebSettings;->setCacheMode(I)V

    .line 60
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    new-instance v1, Lcom/hamidyarali/iranbasketballpro/MainActivity$AssetClient;

    const/4 v2, 0x0

    invoke-direct {v1, p0, v2}, Lcom/hamidyarali/iranbasketballpro/MainActivity$AssetClient;-><init>(Lcom/hamidyarali/iranbasketballpro/MainActivity;Lcom/hamidyarali/iranbasketballpro/MainActivity$1;)V

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V

    .line 61
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {p0, v0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->setContentView(Landroid/view/View;)V

    .line 62
    invoke-direct {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->hideSystemUi()V

    .line 63
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    const-string v1, "https://appassets.androidplatform.net/index.html"

    invoke-virtual {v0, v1}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V

    .line 64
    return-void

    .line 43
    :catch_0
    move-exception v0

    goto :goto_0
.end method

.method protected onDestroy()V
    .locals 1

    .prologue
    .line 157
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    if-eqz v0, :cond_0

    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->destroy()V

    const/4 v0, 0x0

    iput-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    .line 158
    :cond_0
    invoke-super {p0}, Landroid/app/Activity;->onDestroy()V

    .line 159
    return-void
.end method

.method protected onPause()V
    .locals 3

    .prologue
    .line 141
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    if-eqz v0, :cond_0

    .line 142
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    const-string v1, "(function(){try{window.__ic&&window.__ic.save&&window.__ic.save();window.dispatchEvent(new Event(\'pagehide\'))}catch(e){}})()"

    const/4 v2, 0x0

    invoke-virtual {v0, v1, v2}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V

    .line 143
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->onPause()V

    .line 145
    :cond_0
    invoke-super {p0}, Landroid/app/Activity;->onPause()V

    .line 146
    return-void
.end method

.method protected onResume()V
    .locals 1

    .prologue
    .line 150
    invoke-super {p0}, Landroid/app/Activity;->onResume()V

    .line 151
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    if-eqz v0, :cond_0

    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity;->web:Landroid/webkit/WebView;

    invoke-virtual {v0}, Landroid/webkit/WebView;->onResume()V

    .line 152
    :cond_0
    invoke-direct {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->hideSystemUi()V

    .line 153
    return-void
.end method

.method public onWindowFocusChanged(Z)V
    .locals 0

    .prologue
    .line 122
    invoke-super {p0, p1}, Landroid/app/Activity;->onWindowFocusChanged(Z)V

    .line 123
    if-eqz p1, :cond_0

    invoke-direct {p0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->hideSystemUi()V

    .line 124
    :cond_0
    return-void
.end method
