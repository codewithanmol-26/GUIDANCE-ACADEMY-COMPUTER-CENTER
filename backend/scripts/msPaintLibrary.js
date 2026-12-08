// All 75 bilingual MCQs from ADCA_Sem2_MS_Paint_MCQ_Practice_Guidance_Academy.pdf
const SUB = 'MS Paint';
const q = (topic, en, hi, options, ansLetter) => ({
  subject: SUB,
  topic,
  text: `${en}\n${hi}`,
  options,
  correct: 'abcd'.indexOf(ansLetter),
  marks: 1,
  negative: 0
});

module.exports = [
  // Topic 1: What is MS Paint? How to open it
  q('Topic 1: What is MS Paint? How to open it', 'Q1. MS Paint is a ____ software.', 'MS Paint ____ सॉफ्टवेयर है।', ['Utility', 'Application', 'System', 'Firmware'], 'b'),
  q('Topic 1: What is MS Paint? How to open it', 'Q2. Run box command for Paint is ____.', 'Run box में Paint का कमांड ____ है।', ['notepad', 'mspaint', 'msword', 'paint.doc'], 'b'),
  q('Topic 1: What is MS Paint? How to open it', 'Q3. Run box opens with ____.', 'Run box ____ से खुलता है।', ['Windows + R', 'Ctrl + R', 'Shift + R', 'Alt + R'], 'a'),
  q('Topic 1: What is MS Paint? How to open it', 'Q4. Pictures in Paint are made of ____.', 'Paint चित्र ____ से बनते हैं।', ['Cells', 'Icons', 'Bytes', 'Pixels'], 'd'),
  q('Topic 1: What is MS Paint? How to open it', 'Q5. Full name of MS Paint is ____.', 'MS Paint का पूरा नाम ____ है।', ['Micro Paint', 'Microsoft Paint', 'Master Paint', 'Main Paint'], 'b'),

  // Topic 2: MS Paint — Home Screen
  q('Topic 2: MS Paint — Home Screen', 'Q6. The white area where we draw is the ____.', 'चित्र बनाने की सफ़ेद जगह ____ कहलाती है।', ['Status bar', 'Title bar', 'Ribbon', 'Canvas'], 'd'),
  q('Topic 2: MS Paint — Home Screen', 'Q7. Tabs of classic Paint are ____.', 'क्लासिक Paint के टैब ____ हैं।', ['Insert, Layout', 'Design, Slide Show', 'Data, Review', 'File, Home, View'], 'd'),
  q('Topic 2: MS Paint — Home Screen', 'Q8. The bottom strip of the Paint window is the ____.', 'विंडो की सबसे नीचे की पट्टी ____ है।', ['Menu bar', 'Ribbon', 'Status bar', 'Title bar'], 'c'),
  q('Topic 2: MS Paint — Home Screen', 'Q9. Default Color 1 is ____.', 'डिफ़ॉल्ट Color 1 ____ होता है।', ['Black', 'Red', 'White', 'Blue'], 'a'),
  q('Topic 2: MS Paint — Home Screen', 'Q10. A new Paint file is named ____.', 'नई Paint फ़ाइल का नाम ____ होता है।', ['Untitled', 'Drawing', 'Paint1', 'New1'], 'a'),

  // Topic 3: Title Bar
  q('Topic 3: Title Bar', 'Q11. In the file name flag.png, ".png" is called the ____.', 'फ़ाइल नाम flag.png में ".png" को ____ कहते हैं।', ['Canvas', 'Folder', 'Extension', 'Pixel'], 'c'),
  q('Topic 3: Title Bar', 'Q12. After saving as flag.png, title bar shows ____.', 'flag.png नाम से सेव करने पर टाइटल बार में ____ दिखता है।', ['flag', 'Untitled - Paint', 'Paint only', 'flag.png - Paint'], 'd'),
  q('Topic 3: Title Bar', 'Q13. Double-click on title bar will ____ the window.', 'टाइटल बार पर डबल-क्लिक से विंडो ____ होती है।', ['Copy', 'Print', 'Delete', 'Maximize/Restore'], 'd'),
  q('Topic 3: Title Bar', 'Q14. Title bar is at the ____ of the window.', 'टाइटल बार विंडो के ____ होता है।', ['Top', 'Middle', 'Bottom', 'Left'], 'a'),
  q('Topic 3: Title Bar', 'Q15. Save button is on the ____.', 'Save बटन ____ में होता है।', ['Quick Access Toolbar', 'Canvas', 'Scroll bar', 'Status bar'], 'a'),

  // Topic 4: Customize Quick Access Toolbar
  q('Topic 4: Customize Quick Access Toolbar', 'Q16. QAT stands for ____.', 'QAT का पूरा नाम ____ है।', ['Quick Access Toolbar', 'Quick Action Tab', 'Quality Tool', 'Quit All Tools'], 'a'),
  q('Topic 4: Customize Quick Access Toolbar', 'Q17. Default tools of QAT are ____.', 'QAT के डिफ़ॉल्ट टूल ____ हैं।', ['Save, Undo, Redo', 'Zoom, Help', 'New, Open, Print', 'Cut, Copy, Paste'], 'a'),
  q('Topic 4: Customize Quick Access Toolbar', 'Q18. To add a tool to QAT we ____ it in the customize menu.', 'QAT में टूल जोड़ने के लिए मेन्यू में उस पर ____ करते हैं।', ['Print', 'Tick', 'Delete', 'Rename'], 'b'),
  q('Topic 4: Customize Quick Access Toolbar', 'Q19. QAT is placed in the ____.', 'QAT ____ में रहता है।', ['Scroll bar', 'Title bar', 'Canvas', 'Status bar'], 'b'),
  q('Topic 4: Customize Quick Access Toolbar', 'Q20. Which is NOT in the customize list?', 'इनमें से कौन customize सूची में नहीं है?', ['Watercolor brush', 'Print preview', 'Open', 'Send in email'], 'a'),

  // Topic 5: Close, Maximize and Minimize Buttons
  q('Topic 5: Close, Maximize and Minimize Buttons', 'Q21. The button that hides a window to the taskbar is ____.', 'विंडो को टास्कबार में छिपाने वाला बटन ____ है।', ['Close', 'Maximize', 'Minimize', 'Help'], 'c'),
  q('Topic 5: Close, Maximize and Minimize Buttons', 'Q22. After maximizing, the middle button becomes ____.', 'Maximize के बाद बीच का बटन ____ बन जाता है।', ['Close', 'Restore Down', 'Zoom', 'Undo'], 'b'),
  q('Topic 5: Close, Maximize and Minimize Buttons', 'Q23. Shortcut key to close a window is ____.', 'विंडो बंद करने का शॉर्टकट ____ है।', ['Ctrl + C', 'Ctrl + F4', 'Alt + F1', 'Alt + F4'], 'd'),
  q('Topic 5: Close, Maximize and Minimize Buttons', 'Q24. Window buttons are at the ____ corner.', 'विंडो बटन ____ कोने में होते हैं।', ['Bottom-left', 'Top-left', 'Bottom-right', 'Top-right'], 'd'),
  q('Topic 5: Close, Maximize and Minimize Buttons', 'Q25. Unsaved picture on Close shows a ____ message.', 'अनसेव चित्र पर Close करने से ____ संदेश आता है।', ['Zoom', 'Save changes?', 'Welcome', 'Print'], 'b'),

  // Topic 6: Vertical and Horizontal Scroll Bars
  q('Topic 6: Vertical and Horizontal Scroll Bars', 'Q26. The scroll bar on the right side is ____.', 'दाईं ओर का स्क्रॉल बार ____ है।', ['Status', 'Horizontal', 'Diagonal', 'Vertical'], 'd'),
  q('Topic 6: Vertical and Horizontal Scroll Bars', 'Q27. Horizontal scroll bar moves the picture ____.', 'हॉरिज़ॉन्टल स्क्रॉल बार चित्र को ____ खिसकाता है।', ['Up-down', 'Left-right', 'Rotate', 'Zoom'], 'b'),
  q('Topic 6: Vertical and Horizontal Scroll Bars', 'Q28. Scroll bars are needed when the picture is ____ than the window.', 'स्क्रॉल बार तब चाहिए जब चित्र विंडो से ____ हो।', ['Smaller', 'Larger', 'Equal', 'Empty'], 'b'),
  q('Topic 6: Vertical and Horizontal Scroll Bars', 'Q29. Horizontal scroll bar is at the ____.', 'हॉरिज़ॉन्टल स्क्रॉल बार ____ होता है।', ['Left', 'Top', 'Title', 'Bottom'], 'd'),
  q('Topic 6: Vertical and Horizontal Scroll Bars', 'Q30. Turning the mouse wheel in Paint ____ the picture.', 'Paint में माउस व्हील घुमाने से चित्र ____ होता है।', ['Saves', 'Scrolls up/down', 'Prints', 'Deletes'], 'b'),

  // Topic 7: Zoom Level
  q('Topic 7: Zoom Level', 'Q31. Default zoom level of Paint is ____.', 'Paint का डिफ़ॉल्ट ज़ूम ____ है।', ['800%', '100%', '200%', '50%'], 'b'),
  q('Topic 7: Zoom Level', 'Q32. Maximum zoom of Paint is ____.', 'Paint का अधिकतम ज़ूम ____ है।', ['200%', '800%', '400%', '1000%'], 'b'),
  q('Topic 7: Zoom Level', 'Q33. Zoom changes the ____ of the picture.', 'ज़ूम चित्र का ____ बदलता है।', ['Colour', 'Look on screen', 'Real size', 'File name'], 'b'),
  q('Topic 7: Zoom Level', 'Q34. Zoom controls are at the ____ of the window.', 'ज़ूम कंट्रोल विंडो के ____ होते हैं।', ['Top-left', 'Ribbon only', 'Bottom-right', 'Title bar'], 'c'),
  q('Topic 7: Zoom Level', 'Q35. Shortcut for zoom in is ____.', 'Zoom in का शॉर्टकट ____ है।', ['Ctrl + Z', 'Alt + F4', 'Ctrl + PgUp', 'F1'], 'c'),

  // Topic 8: Status Bar
  q('Topic 8: Status Bar', 'Q36. Status bar is at the ____ of the window.', 'स्टेटस बार विंडो के ____ होता है।', ['Bottom', 'Right', 'Top', 'Left'], 'a'),
  q('Topic 8: Status Bar', 'Q37. Status bar shows the mouse ____.', 'स्टेटस बार माउस की ____ दिखाता है।', ['Position', 'Colour', 'Speed', 'Brand'], 'a'),
  q('Topic 8: Status Bar', 'Q38. Canvas size is written in ____.', 'कैनवास साइज़ ____ में लिखा होता है।', ['Words', 'Litres', 'Pages', 'Pixels'], 'd'),
  q('Topic 8: Status Bar', 'Q39. To hide the status bar use the ____ tab.', 'स्टेटस बार छिपाने के लिए ____ टैब है।', ['File', 'Home', 'View', 'Help'], 'c'),
  q('Topic 8: Status Bar', 'Q40. Which is NOT shown in the status bar?', 'इनमें से कौन स्टेटस बार में नहीं दिखता?', ['Zoom', 'Ribbon tabs', 'Canvas size', 'Cursor position'], 'b'),

  // Topic 9: Help Option
  q('Topic 9: Help Option', 'Q41. Help key of Paint is ____.', 'Paint की Help कुंजी ____ है।', ['F1', 'F9', 'F5', 'F12'], 'a'),
  q('Topic 9: Help Option', 'Q42. Help button symbol is ____.', 'Help बटन का चिह्न ____ है।', ['@', '#', '?', '!'], 'c'),
  q('Topic 9: Help Option', 'Q43. Online help needs ____.', 'ऑनलाइन हेल्प के लिए ____ चाहिए।', ['Mouse pad', 'Scanner', 'Internet', 'Printer'], 'c'),
  q('Topic 9: Help Option', 'Q44. Help button is at the ____ of Paint.', 'Help बटन Paint के ____ होता है।', ['Canvas', 'Status bar', 'Top-right', 'Bottom-left'], 'c'),
  q('Topic 9: Help Option', 'Q45. Help is used to ____.', 'Help का उपयोग ____ के लिए होता है।', ['Get guidance', 'Zoom', 'Draw', 'Print'], 'a'),

  // Topic 10: File Menu
  q('Topic 10: File Menu', 'Q46. To save a picture with a new name we use ____.', 'नया नाम देकर सेव करने के लिए ____ उपयोग करते हैं।', ['Print', 'Open', 'Exit', 'Save as'], 'd'),
  q('Topic 10: File Menu', 'Q47. Shortcut for Save as is ____.', 'Save as का शॉर्टकट ____ है।', ['F12', 'F5', 'F11', 'F1'], 'a'),
  q('Topic 10: File Menu', 'Q48. Properties shortcut is ____.', 'Properties का शॉर्टकट ____ है।', ['Ctrl + N', 'Ctrl + E', 'Ctrl + O', 'Ctrl + P'], 'b'),
  q('Topic 10: File Menu', 'Q49. The option that closes Paint is ____.', 'Paint बंद करने वाला विकल्प ____ है।', ['Exit', 'New', 'Open', 'Print'], 'a'),
  q('Topic 10: File Menu', 'Q50. Set as desktop background makes the picture a ____.', 'Set as desktop background चित्र को ____ बनाता है।', ['Wallpaper', 'Shape', 'Brush', 'Font'], 'a'),

  // Topic 11: Home Menu (Home tab)
  q('Topic 11: Home Menu (Home tab)', 'Q51. Paste can be used only after ____.', 'Paste ____ के बाद ही चलता है।', ['Zoom', 'Print', 'Save', 'Cut or Copy'], 'd'),
  q('Topic 11: Home Menu (Home tab)', 'Q52. Fill with color uses Color 2 when we ____.', 'Fill with color Color 2 तब लेता है जब ____।', ['Left-click', 'Double-click', 'Press Esc', 'Right-click'], 'd'),
  q('Topic 11: Home Menu (Home tab)', 'Q53. Outline of a shape uses ____.', 'शेप का Outline ____ से बनता है।', ['Color picker', 'Color 1', 'Eraser', 'Color 2'], 'b'),
  q('Topic 11: Home Menu (Home tab)', 'Q54. Invert selection ____.', 'Invert selection ____।', ['Rotates the picture', 'Zooms', 'Deletes the picture', 'Selects everything except the selected part'], 'd'),
  q('Topic 11: Home Menu (Home tab)', 'Q55. Transparent selection makes the ____ of selected part see-through.', 'Transparent selection चुने हिस्से का ____ पारदर्शी करता है।', ['File name', 'Title', 'Border', 'Background colour'], 'd'),
  q('Topic 11: Home Menu (Home tab)', 'Q56. Crop keeps ____.', 'Crop ____ रखता है।', ['The whole picture', 'Only colour', 'Only the border', 'Only the selected area'], 'd'),
  q('Topic 11: Home Menu (Home tab)', 'Q57. Which tool picks a colour from the picture?', 'चित्र से रंग कौन-सा टूल उठाता है?', ['Magnifier', 'Eraser', 'Pencil', 'Color picker'], 'd'),
  q('Topic 11: Home Menu (Home tab)', 'Q58. Ctrl + plus (+) in Paint ____.', 'Paint में Ctrl + plus (+) ____।', ['Increases brush size', 'Saves', 'Opens Help', 'Zooms 800%'], 'a'),
  q('Topic 11: Home Menu (Home tab)', 'Q59. Text tool opens a new ____ tab.', 'Text टूल नया ____ टैब खोलता है।', ['Text', 'Insert', 'Data', 'Review'], 'a'),
  q('Topic 11: Home Menu (Home tab)', 'Q60. Cut, Copy and Paste are in the ____ group of the Home tab.', 'Cut, Copy और Paste Home टैब के ____ समूह में हैं।', ['Image', 'Shapes', 'Clipboard', 'Colors'], 'c'),

  // Topic 12: View Menu (View tab)
  q('Topic 12: View Menu (View tab)', 'Q61. Shortcut for Rulers is ____.', 'Rulers का शॉर्टकट ____ है।', ['Ctrl + R', 'F11', 'Ctrl + G', 'Ctrl + U'], 'a'),
  q('Topic 12: View Menu (View tab)', 'Q62. Shortcut for Gridlines is ____.', 'Gridlines का शॉर्टकट ____ है।', ['F1', 'Ctrl + G', 'Ctrl + R', 'F12'], 'b'),
  q('Topic 12: View Menu (View tab)', 'Q63. Full screen key is ____.', 'Full screen कुंजी ____ है।', ['F4', 'F2', 'F11', 'F12'], 'c'),
  q('Topic 12: View Menu (View tab)', 'Q64. Thumbnail becomes active after ____.', 'Thumbnail ____ के बाद सक्रिय होता है।', ['Exit', 'Zoom in', 'Save', 'Print'], 'b'),
  q('Topic 12: View Menu (View tab)', 'Q65. The 100% button brings the picture back to ____.', '100% बटन चित्र को ____ में लाता है।', ['12.5%', '800%', 'Full screen', 'Normal size view'], 'd'),

  // Topic 13: Shortcut Keys of MS Paint
  q('Topic 13: Shortcut Keys of MS Paint', 'Q66. Shortcut for Undo is ____.', 'Undo का शॉर्टकट ____ है।', ['Ctrl + X', 'Ctrl + Z', 'Ctrl + U', 'Ctrl + Y'], 'b'),
  q('Topic 13: Shortcut Keys of MS Paint', 'Q67. Shortcut for Redo is ____.', 'Redo का शॉर्टकट ____ है।', ['Ctrl + Z', 'Ctrl + Y', 'Ctrl + D', 'Ctrl + R'], 'b'),
  q('Topic 13: Shortcut Keys of MS Paint', 'Q68. Select all is ____.', 'Select all ____ है।', ['Ctrl + A', 'Ctrl + S', 'Ctrl + O', 'Ctrl + P'], 'a'),
  q('Topic 13: Shortcut Keys of MS Paint', 'Q69. Shortcut for Copy is ____.', 'Copy का शॉर्टकट ____ है।', ['Ctrl + X', 'Ctrl + C', 'Ctrl + Z', 'Ctrl + V'], 'b'),
  q('Topic 13: Shortcut Keys of MS Paint', 'Q70. PrtScn key is used to take a ____.', 'PrtScn कुंजी ____ लेने के लिए है।', ['Video', 'Screenshot', 'Print out', 'Sound'], 'b'),
  q('Topic 13: Shortcut Keys of MS Paint', 'Q71. Ctrl + P is for ____.', 'Ctrl + P ____ के लिए है।', ['Pencil', 'Paint', 'Print', 'Paste'], 'c'),

  // VVI Questions
  q('VVI Questions (Exam Pattern)', 'Q72. Which group of the Home tab contains Crop, Resize and Rotate?', 'Home टैब के किस समूह में Crop, Resize और Rotate होते हैं?', ['Clipboard', 'Colors', 'Image', 'Shapes'], 'c'),
  q('VVI Questions (Exam Pattern)', 'Q73. Which tab has the options Rulers and Gridlines?', 'Rulers और Gridlines के विकल्प किस टैब में हैं?', ['File', 'Home', 'Help', 'View'], 'd'),
  q('VVI Questions (Exam Pattern)', 'Q74. Which of these is NOT a picture file format?', 'इनमें से कौन चित्र का फ़ाइल फ़ॉर्मेट नहीं है?', ['PNG', 'JPEG', 'DOCX', 'BMP'], 'c'),
  q('VVI Questions (Exam Pattern)', 'Q75. The Eraser tool in Paint replaces the erased area with ____.', 'Paint में Eraser मिटाए हिस्से को ____ से भर देता है।', ['Color 2 (background colour)', 'Color 1 only', 'Black always', 'Transparent always'], 'a')
];
