# 使用者、群組與 RemoveID.ps1（第 5 項，10 分）

::: info 本章對應
第 5 項：建立附表 B 的所有使用者，資訊須與附表 B 完全一致；並撰寫 `RemoveID.ps1`，可刪除 `Student01`–`Student100` 中的**單數號**共 50 個帳號。
:::

## 帳號總表

| 裝置 | 帳號 | 群組 | 密碼 | Login Shell |
| --- | --- | --- | --- | --- |
| Server-01 | `Teacher01`–`Teacher60` | `TeacherGroup` | `Teacher2025@` | – |
| Server-01 | `Student01`–`Student100` | `StudentGroup` | `Student2025@` | – |
| Linux-01 | `Lab01`–`Lab70` | `LabGroup` | `Lab2025@` | `/bin/bash` |
| Notebook-01 | `NBuser` | `Users` | `Skills2025@` | – |

## 0. 先關閉密碼複雜性（順序很重要）

::: danger 建立帳號前先執行這一步
Windows 密碼複雜性禁止密碼包含帳號名稱，而 `Teacher2025@` 含 `Teacher20`、`Student2025@` 含 `Student20`。未先關閉就批次建立帳號，這兩個帳號會失敗並留下已停用的殘留帳號（詳見「[必看：Teacher20 與 Student20 會建不起來](#⚠️-必看-teacher20-與-student20-會建不起來)」）。

```powershell
Set-ADDefaultDomainPasswordPolicy -Identity ksvs.edu -ComplexityEnabled $false
```

```powershell
Get-ADDefaultDomainPasswordPolicy -Identity ksvs.edu | Format-List ComplexityEnabled, MinPasswordLength, PasswordHistoryCount
```

![密碼原則查詢：紅框 ComplexityEnabled 為 False](/img/users-01-password-policy.png)
:::

試題沒有規定網域密碼原則，本指南建完帳號後就讓複雜性維持關閉。想恢復也可以：在第 3 節學生帳號建完之後執行 `Set-ADDefaultDomainPasswordPolicy -Identity ksvs.edu -ComplexityEnabled $true`。已經建好的帳號不受影響（本指南沒有實測恢復這一步）。

## 1. 建立群組

先建好 OU（沒有這一步，下面帶 -Path 的指令會全部失敗）

```powershell
New-ADOrganizationalUnit -Name "KSVS"     -Path "DC=ksvs,DC=edu" -ErrorAction SilentlyContinue
```

```powershell
New-ADOrganizationalUnit -Name "Teachers" -Path "OU=KSVS,DC=ksvs,DC=edu" -ErrorAction SilentlyContinue
```

```powershell
New-ADOrganizationalUnit -Name "Students" -Path "OU=KSVS,DC=ksvs,DC=edu" -ErrorAction SilentlyContinue
```

```powershell
New-ADGroup -Name "TeacherGroup" -GroupScope Global -GroupCategory Security -Path "OU=KSVS,DC=ksvs,DC=edu"
```

```powershell
New-ADGroup -Name "StudentGroup" -GroupScope Global -GroupCategory Security -Path "OU=KSVS,DC=ksvs,DC=edu"
```

若已照 [AD DS 章](/guide/ad-ds) 建立過 OU，上面的 OU 三行會顯示紅字的「已存在」錯誤（`-ErrorAction SilentlyContinue` 也擋不掉 AD 指令的錯誤顯示），直接往下做群組即可。

也可以不建立 OU：移除上下指令中的 `-Path`，帳號會建在預設的 `CN=Users` 容器。前後做法保持一致即可；本指南截圖採用 `OU=KSVS`。

## 2. 批次建立教師帳號

```powershell
1..60 | ForEach-Object {
  $n = "{0:D2}" -f $_
  New-ADUser -Name "Teacher$n" -SamAccountName "Teacher$n" -Path "OU=Teachers,OU=KSVS,DC=ksvs,DC=edu" -UserPrincipalName "Teacher$n@ksvs.edu" -AccountPassword (ConvertTo-SecureString "Teacher2025@" -AsPlainText -Force) -Enabled $true -ChangePasswordAtLogon $false
  Add-ADGroupMember -Identity "TeacherGroup" -Members "Teacher$n"
}
```

## 3. 批次建立學生帳號

```powershell
1..100 | ForEach-Object {
  $n = "{0:D2}" -f $_
  New-ADUser -Name "Student$n" -SamAccountName "Student$n" -Path "OU=Students,OU=KSVS,DC=ksvs,DC=edu" -UserPrincipalName "Student$n@ksvs.edu" -AccountPassword (ConvertTo-SecureString "Student2025@" -AsPlainText -Force) -Enabled $true -ChangePasswordAtLogon $false
  Add-ADGroupMember -Identity "StudentGroup" -Members "Student$n"
}
```

`{0:D2}` 不可省略：`"{0:D2}" -f 1` 產生 `01`，`-f 100` 產生 `100`；直接寫 `"Teacher$_"` 會變成 `Teacher1`，與附表 B 不符。

## ⚠️ 必看：Teacher20 與 Student20 會建不起來

Windows 密碼複雜性規定密碼不可包含帳號名稱，而 `Teacher2025@` 剛好包含 `Teacher20`：

```text
Teacher2025@
^^^^^^^ 20  ← 與帳號 Teacher20 相同
```

因此建立 `Teacher20` 時會出現錯誤：

```text
New-ADUser : 密碼不符合網域的長度、複雜性或歷程記錄要求。
  + CategoryInfo : InvalidData: (CN=Teacher20,CN=Users,DC=ksvs,DC=edu:...)
  + FullyQualifiedErrorId : ActiveDirectoryServer:1325
```

`Student20` 同理（`Student2025@` 含 `Student20`）；其餘 158 個帳號不受影響。

### 為什麼不能事後直接重跑

`New-ADUser` 先建物件再設密碼，密碼被拒時會留下無密碼、已停用的帳號，後續操作都會被擋：

| 動作 | 結果 |
| --- | --- |
| 再跑一次 `New-ADUser` | `指定的帳戶已存在` |
| `Enable-ADAccount` | `ERROR_PASSWORD_RESTRICTION (0x52D)`（空密碼同樣不符原則） |
| `Set-ADAccountPassword` | 同樣被複雜性原則擋下 |

### 解法：建帳前關閉密碼複雜性

在建立帳號前先關閉複雜性（同第 0 節），「密碼不得包含帳號名稱」的檢查會一併停用：

```powershell
Set-ADDefaultDomainPasswordPolicy -Identity ksvs.edu -ComplexityEnabled $false
```

確認：

```powershell
Get-ADDefaultDomainPasswordPolicy -Identity ksvs.edu | Format-List ComplexityEnabled, MinPasswordLength, PasswordHistoryCount
```

建議順序：

```text
安裝 DC → 關閉複雜性 → 建立 Teacher／Student／Lab 帳號 → 收工
```

### 若已遇到錯誤

關閉密碼複雜性後，可任選以下方式修復（選擇二較單純）：

選擇一：補密碼再啟用（順序不能顛倒，先啟用一定失敗）

```powershell
Set-ADAccountPassword Teacher20 -Reset -NewPassword (ConvertTo-SecureString "Teacher2025@" -AsPlainText -Force)
```

```powershell
Enable-ADAccount Teacher20
```

```powershell
Add-ADGroupMember TeacherGroup -Members Teacher20
```

選擇二：刪掉重建：

```powershell
Remove-ADUser Teacher20 -Confirm:$false
```

```powershell
New-ADUser -Name Teacher20 -SamAccountName Teacher20 -UserPrincipalName Teacher20@ksvs.edu -Path "OU=Teachers,OU=KSVS,DC=ksvs,DC=edu" -AccountPassword (ConvertTo-SecureString "Teacher2025@" -AsPlainText -Force) -Enabled $true -ChangePasswordAtLogon $false
```

```powershell
Add-ADGroupMember TeacherGroup -Members Teacher20
```

關閉 `ComplexityEnabled` 後，以下三項預設仍有效（本題密碼長度 12 且皆為新帳號，不受影響）：

| 設定 | Server 2022 預設 | 影響 |
| --- | --- | --- |
| `MinPasswordLength` | 7 | 太短仍會被拒 |
| `PasswordHistoryCount` | 24 | 重設為近期用過的密碼會被拒 |
| 細緻密碼原則（PSO） | 無 | 若有套用 PSO 會覆蓋網域預設值 |

確認修復結果：

```powershell
(Get-ADUser Teacher20 -Properties Enabled).Enabled
```

預期：應為 True

```powershell
(Get-ADUser Student20 -Properties Enabled).Enabled
```

預期：應為 True

```powershell
(Get-ADUser -Filter "SamAccountName -like 'Student*'").Count
```

預期：應為 100

## 4. 驗證

![批次建立結果：教師 60、學生 100、群組成員數與 Teacher20／Student20 啟用狀態皆正確](/img/users-02-created.png)

```powershell
(Get-ADUser -Filter "SamAccountName -like 'Teacher*'").Count
```

預期：應為 60

```powershell
(Get-ADUser -Filter "SamAccountName -like 'Student*'").Count
```

預期：應為 100

```powershell
Get-ADGroupMember TeacherGroup | Measure-Object
```

預期：應為 60

```powershell
Get-ADGroupMember StudentGroup | Measure-Object
```

預期：應為 100

抽查命名格式：

```powershell
Get-ADUser -Filter "SamAccountName -like 'Student0*'" | Select-Object -First 5 Name
```

![ADUC：OU=KSVS → Students 底下的學生帳號清單](/img/users-03-aduc-students.png)

![ADUC：OU=KSVS 底下的 StudentGroup 與 TeacherGroup](/img/users-04-aduc-groups.png)

## 5. 撰寫 RemoveID.ps1

固定檔名為 `RemoveID.ps1`（建議放在 `C:\Scripts\RemoveID.ps1`），刪除 `Student01`–`Student100` 中的單數號（01、03、05…99，共 50 個帳號）。先建立資料夾（全新安裝的 Server-01 沒有 `C:\Scripts`，直接存檔會失敗）：

```powershell
New-Item -ItemType Directory -Path C:\Scripts -Force
```

```powershell
# C:\Scripts\RemoveID.ps1
# 刪除 Student01~Student100 中的單數號帳號（共 50 個）

Import-Module ActiveDirectory

$removed = 0
foreach ($i in 1..100) {
    if ($i % 2 -eq 1) {
        $name = "Student{0:D2}" -f $i
        $user = Get-ADUser -Filter "SamAccountName -eq '$name'" -ErrorAction SilentlyContinue
        if ($user) {
            Remove-ADUser -Identity $user -Confirm:$false
            Write-Host "已刪除 $name"
            $removed++
        } else {
            Write-Host "略過 $name（不存在）"
        }
    }
}
Write-Host "共刪除 $removed 個帳號"
```

::: warning 評分當下才執行
題目要求「於評分時執行之」。評審到場前 100 個學生帳號都必須存在，切勿提前執行，否則「建立附表 B 使用者」會少 50 個帳號。
:::

### 執行與驗證（評分時）

```powershell
Set-ExecutionPolicy RemoteSigned -Scope LocalMachine -Force
```

```powershell
C:\Scripts\RemoveID.ps1
```

確認共刪除 50 個帳號，且剩餘皆為偶數編號（`$i % 2 -eq 1` 代表單數編號）：

```powershell
(Get-ADUser -Filter "SamAccountName -like 'Student*'").Count
```

預期：應剩 50

```powershell
Get-ADUser -Filter "SamAccountName -eq 'Student01'"
```

預期：應找不到

```powershell
Get-ADUser -Filter "SamAccountName -eq 'Student02'"
```

預期：應存在

## 6. Linux 與 Notebook 的帳號

| 裝置 | 做法 |
| --- | --- |
| Linux-01 | 見 [Linux-01（Fedora）](/guide/linux#_3-建立-lab01–lab70) |
| Notebook-01 | 本機帳號 `NBuser`，密碼 `Skills2025@`，加入 `Users` 群組 |

Notebook-01 須加入 `ksvs.edu` 網域（第 5 項要求可用 AD 登入），同時保留本機 `NBuser` 帳號：

```powershell
net user NBuser Skills2025@ /add
```

新增的本機帳號預設就在 `Users` 群組裡，不必再加（再加一次會回報「已經是群組成員」）。確認：

```powershell
net localgroup Users
```

預期：成員清單裡有 `NBuser`（已在 WK-01 實測，見 [Notebook-01 章](/guide/notebook) §4.4）。

## 常見問題

| 症狀 | 原因 | 處理 |
| --- | --- | --- |
| 帳號變成 `Teacher1` | 未以 `{0:D2}` 補零 | 重新建立或以 `Rename-ADObject` 更名 |
| 建立到一半失敗 | 未先關閉密碼複雜性（Teacher20／Student20 會失敗） | 回到本章第 0 節關閉原則，再依「必看」一節修復殘留帳號 |
| `RemoveID.ps1` 無法執行 | 執行原則限制 | 執行 `Set-ExecutionPolicy RemoteSigned` |
| 刪完剩 51 個 | 迴圈範圍錯誤（0..100 或 1..101） | 應為 `1..100` 且只刪單數 |
| 群組成員數不對 | `Add-ADGroupMember` 迴圈未完整執行 | 逐一確認或重新加入 |

## 對應評分

> **第 5 項**：建立附表 B 使用者，所有資訊與附表 B 完全一致；`RemoveID.ps1` 可刪除 50 個單數帳號。
