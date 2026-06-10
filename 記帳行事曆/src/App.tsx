import { useState, useMemo, useEffect } from "react";
import "./App.css";

interface Transaction {
  title: string;
  amount: number;
  type: "income" | "expense";
}

function App() {
  // 儲存帳目資料，Key 是日期字串 (例如 "2026-06-10")
  const [records, setRecords] = useState<Record<string, Transaction[]>>({});
  // 控制目前顯示「行事曆」還是「輸入頁」
  const [view, setView] = useState<"calendar" | "entry" | "detail">("calendar"); // 新增 detail 視圖
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 10) // 預設為今天的日期 (YYYY-MM-DD)
  );

  // 行事曆的當前月份和年份
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1); // 1-12
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  // 輸入框的暫存狀態
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");

  // 計算總餘額 (右上角顯示)
  const totalBalance = useMemo(() => 
    Object.values(records).flat().reduce((acc, curr) => {
      return curr.type === "income" ? acc + curr.amount : acc - curr.amount; // 修正：確保計算正確
    }, 0), [records]);

  // 點擊日期時觸發
  const handleDateClick = (day: number) => {
    // 修正：使用當前選擇的年、月來組合日期字串
    const dateStr = `${currentYear}-${currentMonth.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    setSelectedDate(dateStr);
    setView("entry");
  };

  // 安全地計算字串表達式 (例如 "80+35")
  const evaluateExpression = (expr: string): number => {
    try {
      // 使用 Function 代替 eval 較為安全
      // eslint-disable-next-line no-new-func
      const result = new Function(`return ${expr}`)();
      return typeof result === 'number' && isFinite(result) ? result : 0;
    } catch {
      return 0;
    }
  };

  // 處理計算機按鍵點擊
  const handleCalcClick = (val: string) => {
    if (val === "C") {
      setAmount("");
    } else if (val === "DEL") { // 新增刪除按鈕功能
      setAmount(prev => prev.slice(0, -1));
    } else if (val === "=") {
      const result = evaluateExpression(amount);
      setAmount(result.toString());
    } else {
      setAmount(prev => {
        // 避免開頭輸入運算子 (除了負號)
        if (prev === "" && ['+', '*', '/'].includes(val)) {
          return prev;
        }
        // 避免在同一個數字中有多個小數點
        if (val === '.' && prev.split(/[\+\-\*\/]/).pop()?.includes('.')) {
          return prev;
        }
        // 避免連續輸入運算子 (允許替換運算子，例如 10+ 變成 10*)
        const lastChar = prev.slice(-1);
        if (['+', '-', '*', '/'].includes(lastChar) && ['+', '-', '*', '/'].includes(val)) {
          // 如果前一個字元是運算子，且當前輸入也是運算子，則替換掉前一個
          return prev.slice(0, -1) + val;
        }
        // 正常追加
        return prev + val;
      });
    }
  };

  // 儲存帳目並回首頁
  const handleSave = (type: "income" | "expense") => {
    const finalAmount = evaluateExpression(amount);
    if (!title || finalAmount <= 0) return;

    const newTx: Transaction = {
      title,
      amount: finalAmount,
      type,
    };
    setRecords((prev) => ({
      ...prev,
      [selectedDate]: [...(prev[selectedDate] || []), newTx],
    }));
    // 重置輸入並回首頁
    setTitle("");
    setAmount("");
    setView("calendar");
  };

  // 切換月份
  const handleMonthChange = (direction: "prev" | "next") => {
    setCurrentMonth(prevMonth => {
      let newMonth = prevMonth;
      let newYear = currentYear;

      if (direction === "prev") {
        newMonth--;
        if (newMonth < 1) {
          newMonth = 12;
          newYear--;
        }
      } else { // next
        newMonth++;
        if (newMonth > 12) {
          newMonth = 1;
          newYear++;
        }
      }
      setCurrentYear(newYear);
      return newMonth;
    });
  };

  // 取得當前月份的天數
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonth, 0).getDate();
  }, [currentYear, currentMonth]);

  // 取得當前月份第一天是星期幾 (0: 日, 1: 一, ..., 6: 六)
  const firstDayOfMonth = useMemo(() => {
    return new Date(currentYear, currentMonth - 1, 1).getDay();
  }, [currentYear, currentMonth]);

  // 確保當 selectedDate 改變時，日曆顯示的月份也跟著改變
  useEffect(() => {
    const date = new Date(selectedDate);
    setCurrentYear(date.getFullYear());
    setCurrentMonth(date.getMonth() + 1);
  }, [selectedDate]);

  const monthNames = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
  // --- 輸入畫面 (Entry View) ---
  if (view === "entry") {
    return (
      <div className="app">
        <header className="header">
          <h1>📅 {selectedDate} 記帳</h1>
        </header>
        <div className="entry-form" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input placeholder="項目名稱 (例如：午餐)" value={title} onChange={(e) => setTitle(e.target.value)} />
          
          {/* 金額顯示區域 */}
          <div className="calc-screen" style={{ 
            backgroundColor: '#f0f0f0', 
            padding: '15px', 
            textAlign: 'right', 
            fontSize: '1.5rem', 
            borderRadius: '5px',
            minHeight: '1.5rem',
            border: '1px solid #ccc'
          }}>
            {amount || "0"}
          </div>

          {/* 計算機按鍵面板 */}
          <div className="calc-grid" style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(4, 1fr)', 
            gap: '8px',
            marginTop: '10px'
          }}>
            {["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "DEL", "+"].map(btn => ( // 新增 DEL 按鈕
              <button 
                key={btn} 
                onClick={() => handleCalcClick(btn)}
                style={{ padding: '15px', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                {btn}
              </button>
            ))}
          </div>

          <div className="actions" style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button onClick={() => handleSave("income")} style={{ flex: 1, backgroundColor: 'green', color: 'white', padding: '15px' }}>存入收入</button>
            <button onClick={() => handleSave("expense")} style={{ flex: 1, backgroundColor: 'red', color: 'white', padding: '15px' }}>存入支出</button>
          </div>
          <button onClick={() => setView("calendar")} style={{ padding: '10px' }}>返回日曆</button>
        </div>
      </div>
    );
  }

  // --- 行事曆畫面 (Calendar View) ---
  return (
    <div className="app">
      <div className="top-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px' }}>
        <h1>💰 記帳日曆</h1>
        <div className="balance" style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>
          總餘額: <span style={{ color: totalBalance >= 0 ? 'green' : 'red' }}>${totalBalance}</span>
        </div>
      </div>

      <div className="calendar">
        <div className="header">
          <button onClick={() => handleMonthChange("prev")}>◀</button>
          <h2>{currentYear} 年 {monthNames[currentMonth - 1]}</h2>
          <button onClick={() => handleMonthChange("next")}>▶</button>
        </div>

        <div className="week">
          <div>日</div>
          <div>一</div>
          <div>二</div>
          <div>三</div>
          <div>四</div>
          <div>五</div>
          <div>六</div>
        </div>

        <div className="days">
          {/* 依照當月第一天是星期幾，補足前面的空白格，讓日期對準正確的星期 */}
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} style={{ background: 'transparent', cursor: 'default' }}></div>
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1; // 日期從 1 開始
            const dateStr = `${currentYear}-${currentMonth.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
            const dayTransactions = records[dateStr] || [];

            // 分別計算當天總收入與總支出
            const dayIncome = dayTransactions
              .filter(t => t.type === 'income')
              .reduce((acc, curr) => acc + curr.amount, 0);
            const dayExpenses = dayTransactions
              .filter(t => t.type === 'expense')
              .reduce((acc, curr) => acc + curr.amount, 0);

            return ( // 修正：使用 dateStr 作為 key
              <div className="day" key={dateStr} onClick={() => handleDateClick(day)} style={{ cursor: 'pointer' }}>
                <span>{day}</span>
                <div style={{ fontSize: '11px', marginTop: '5px' }}>
                  {dayIncome > 0 && <p style={{ color: 'green', margin: 0 }}>+${dayIncome}</p>}
                  {dayExpenses > 0 && <p style={{ color: 'red', margin: 0 }}>-${dayExpenses}</p>}
                  {dayIncome === 0 && dayExpenses === 0 && <p style={{ color: '#999', margin: 0 }}>$0</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default App;