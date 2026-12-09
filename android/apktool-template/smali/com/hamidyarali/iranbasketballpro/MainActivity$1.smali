.class Lcom/hamidyarali/iranbasketballpro/MainActivity$1;
.super Ljava/lang/Object;
.source "MainActivity.java"

# interfaces
.implements Landroid/webkit/ValueCallback;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Lcom/hamidyarali/iranbasketballpro/MainActivity;->onBackPressed()V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x0
    name = null
.end annotation

.annotation system Ldalvik/annotation/Signature;
    value = {
        "Ljava/lang/Object;",
        "Landroid/webkit/ValueCallback",
        "<",
        "Ljava/lang/String;",
        ">;"
    }
.end annotation


# instance fields
.field final synthetic this$0:Lcom/hamidyarali/iranbasketballpro/MainActivity;


# direct methods
.method constructor <init>(Lcom/hamidyarali/iranbasketballpro/MainActivity;)V
    .locals 0

    .prologue
    .line 131
    iput-object p1, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity$1;->this$0:Lcom/hamidyarali/iranbasketballpro/MainActivity;

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public bridge synthetic onReceiveValue(Ljava/lang/Object;)V
    .locals 0

    .prologue
    .line 131
    check-cast p1, Ljava/lang/String;

    invoke-virtual {p0, p1}, Lcom/hamidyarali/iranbasketballpro/MainActivity$1;->onReceiveValue(Ljava/lang/String;)V

    return-void
.end method

.method public onReceiveValue(Ljava/lang/String;)V
    .locals 1

    .prologue
    .line 134
    if-eqz p1, :cond_0

    const-string v0, "exit"

    invoke-virtual {p1, v0}, Ljava/lang/String;->indexOf(Ljava/lang/String;)I

    move-result v0

    if-gez v0, :cond_0

    const-string v0, "null"

    invoke-virtual {p1, v0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z

    move-result v0

    if-eqz v0, :cond_1

    :cond_0
    iget-object v0, p0, Lcom/hamidyarali/iranbasketballpro/MainActivity$1;->this$0:Lcom/hamidyarali/iranbasketballpro/MainActivity;

    invoke-virtual {v0}, Lcom/hamidyarali/iranbasketballpro/MainActivity;->finish()V

    .line 135
    :cond_1
    return-void
.end method
