"use client";
import { useState, useRef, useCallback } from "react";
import { signOut } from "next-auth/react"
import Image from "next/image";
import { faImages, faTrashAlt, faUpload, faSearchPlus } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ToastContainer } from "react-toastify";
import { toast } from "react-toastify";
import { useEffect } from 'react';
import Footer from '@/components/Footer'
import Link from "next/link";
import LoadingOverlay from "@/components/LoadingOverlay";

// ============================================================
// i18n 對照表 (zh-TW / en)
// 用法: const t = translations[lang]; t.key 或 t.key(參數)
// 新增語系只需在此物件補一組 key，元件內不需要再改動
// ============================================================
const translations = {
  "zh-TW": {
    siteName: "Dominic Image Host - Temp",
    login: "登入",
    logout: "登出",
    manage: "管理",
    uploadTitle: "圖片或影片上傳",
    uploadHint: (total, ip) => `上傳檔案最大 5 MB；本站已託管 ${total} 張圖片；你目前的 IP 是：${ip}`,
    uploadApi: "上傳接口：",
    optTg: "TG（會失效）",
    optTgChannel: "TG_Channel",
    optR2: "R2",
    opt58img: "58img",
    dragHint: "拖曳檔案到這裡，或直接貼上螢幕截圖上傳",
    chooseImages: "選擇圖片",
    selectedCount: (count, size) => `已選擇 ${count} 張，共 ${size} MB`,
    clear: "清除",
    upload: "上傳",
    tabPreview: "Preview",
    tabHtml: "HTML",
    tabMarkdown: "Markdown",
    tabBbcode: "BBCode",
    tabLinks: "Links",
    unsupportedType: "不支援的檔案類型",
    unknownType: "未知類型",
    toastNoFile: "請選擇要上傳的檔案",
    toastUploadSuccess: (count) => `已成功上傳 ${count} 張圖片`,
    toastCopySuccess: "連結複製成功",
    toastCopyFail: "連結複製失敗",
    errBadRequest: (msg) => `請求無效：${msg}`,
    errForbidden: (msg) => `無權限存取資源：${msg}`,
    errNotFound: (msg) => `找不到資源：${msg}`,
    errServer: (msg) => `伺服器錯誤：${msg}`,
    errUnauthorized: (msg) => `未授權：${msg}`,
    errDefault: (name, msg) => `上傳 ${name} 時發生錯誤：${msg}`,
    errUnknown: (name) => `上傳 ${name} 時發生未知錯誤`,
    langToggle: "EN",
  },
  en: {
    siteName: "Dominic Image Host - Temp",
    login: "Log In",
    logout: "Log Out",
    manage: "Manage",
    uploadTitle: "Upload Images or Videos",
    uploadHint: (total, ip) => `Max file size 5 MB. This site hosts ${total} images. Your IP: ${ip}`,
    uploadApi: "Upload API:",
    optTg: "TG (may expire)",
    optTgChannel: "TG_Channel",
    optR2: "R2",
    opt58img: "58img",
    dragHint: "Drag files here, or paste a screenshot to upload",
    chooseImages: "Choose Images",
    selectedCount: (count, size) => `${count} selected, ${size} MB total`,
    clear: "Clear",
    upload: "Upload",
    tabPreview: "Preview",
    tabHtml: "HTML",
    tabMarkdown: "Markdown",
    tabBbcode: "BBCode",
    tabLinks: "Links",
    unsupportedType: "Unsupported file type",
    unknownType: "Unknown type",
    toastNoFile: "Please select a file to upload",
    toastUploadSuccess: (count) => `Successfully uploaded ${count} image(s)`,
    toastCopySuccess: "Link copied",
    toastCopyFail: "Copy failed",
    errBadRequest: (msg) => `Bad request: ${msg}`,
    errForbidden: (msg) => `Forbidden: ${msg}`,
    errNotFound: (msg) => `Not found: ${msg}`,
    errServer: (msg) => `Server error: ${msg}`,
    errUnauthorized: (msg) => `Unauthorized: ${msg}`,
    errDefault: (name, msg) => `Error uploading ${name}: ${msg}`,
    errUnknown: (name) => `Unknown error uploading ${name}`,
    langToggle: "中",
  },
};

const LoginButton = ({ onClick, href, children }) => (
  <button
    onClick={onClick}
    className="px-4 py-2 mx-2 w-28 sm:w-28 md:w-20 lg:w-16 xl:w-16 2xl:w-20 bg-blue-500 text-white rounded"
  >
    {children}
  </button>
);


export default function Home() {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadedImages, setUploadedImages] = useState([]);
  const [uploadedFilesNum, setUploadedFilesNum] = useState(0);
  const [selectedImage, setSelectedImage] = useState(null); // 追蹤放大檢視的圖片
  const [activeTab, setActiveTab] = useState('preview');
  const [uploading, setUploading] = useState(false);
  const [IP, setIP] = useState('');
  const [Total, setTotal] = useState('?');
  // 預設上傳接口改為 R2（原本是 tgchannel）
  const [selectedOption, setSelectedOption] = useState('r2');
  const [isAuthapi, setisAuthapi] = useState(false);
  const [Loginuser, setLoginuser] = useState('');
  const [boxType, setBoxtype] = useState("img");
  // 語系狀態：預設繁體中文，可切換 en。之後可改用 localStorage 記住使用者選擇
  const [lang, setLang] = useState('en'); // useState('zh-TW');
  const t = translations[lang];

  const origin = typeof window !== 'undefined' ? window.location.origin : '';


  const parentRef = useRef(null);

  let headers = {

    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36",

  }
  useEffect(() => {
    ip();
    getTotal();
    isAuth();


  }, []);
  const ip = async () => {
    try {

      const res = await fetch(`/api/ip`, {
        method: "GET",
        headers: {
          'Content-Type': 'application/json'
        }

      });
      const data = await res.json();
      setIP(data.ip);



    } catch (error) {
      console.error('IP request failed:', error);
    }
  };
  const isAuth = async () => {
    try {

      const res = await fetch(`/api/enableauthapi/isauth`, {
        method: "GET",
        headers: {
          'Content-Type': 'application/json'
        }

      });

      if (res.ok) {
        const data = await res.json();
        setisAuthapi(true)
        setLoginuser(data.role)

      } else {
        setisAuthapi(false)
        setSelectedOption("58img")
      }



    } catch (error) {
      console.error('Auth check failed:', error);
    }
  };

  const getTotal = async () => {
    try {

      const res = await fetch(`/api/total`, {
        method: "GET",
        headers: {
          'Content-Type': 'application/json'
        }

      });
      const data = await res.json();
      setTotal(data.total);



    } catch (error) {
      console.error('Total count request failed:', error);
    }
  }

  const handleFileChange = (event) => {
    const newFiles = event.target.files;
    const filteredFiles = Array.from(newFiles).filter(file =>
      !selectedFiles.find(selFile => selFile.name === file.name));
    // 過濾掉已存在於 uploadedImages 的檔案
    const uniqueFiles = filteredFiles.filter(file =>
      !uploadedImages.find(upImg => upImg.name === file.name)
    );

    setSelectedFiles([...selectedFiles, ...uniqueFiles]);
  };

  const handleClear = () => {
    setSelectedFiles([]);
    setUploadStatus('');
    // setUploadedImages([]);
  };

  const getTotalSizeInMB = (files) => {
    const totalSizeInBytes = Array.from(files).reduce((acc, file) => acc + file.size, 0);
    return (totalSizeInBytes / (1024 * 1024)).toFixed(2); // 轉換為 MB，保留兩位小數
  };



  const handleUpload = async (file = null) => {
    setUploading(true);

    const filesToUpload = file ? [file] : selectedFiles;

    if (filesToUpload.length === 0) {
      toast.error(t.toastNoFile);
      setUploading(false);
      return;
    }

    const formFieldName = selectedOption === "tencent" ? "media" : "file";
    let successCount = 0;

    try {
      for (const file of filesToUpload) {
        const formData = new FormData();

        formData.append(formFieldName, file);

        try {
          const targetUrl = selectedOption === "tgchannel" || selectedOption === "r2"
            ? `/api/enableauthapi/${selectedOption}`
            : `/api/${selectedOption}`;

          const response = await fetch(targetUrl, {
            method: 'POST',
            body: formData,
            headers: headers
          });

          if (response.ok) {
            const result = await response.json();

            file.url = result.url;

            setUploadedImages((prevImages) => [...prevImages, file]);
            setSelectedFiles((prevFiles) => prevFiles.filter(f => f !== file));
            successCount++;
          } else {
            // 嘗試從回應中取出錯誤訊息，取不到就用預設文字
            let errorMsg;
            try {
              const errorData = await response.json();
              errorMsg = errorData.message || t.errDefault(file.name, '');
            } catch (jsonError) {
              errorMsg = t.errUnknown(file.name);
            }

            switch (response.status) {
              case 400:
                toast.error(t.errBadRequest(errorMsg));
                break;
              case 403:
                toast.error(t.errForbidden(errorMsg));
                break;
              case 404:
                toast.error(t.errNotFound(errorMsg));
                break;
              case 500:
                toast.error(t.errServer(errorMsg));
                break;
              case 401:
                toast.error(t.errUnauthorized(errorMsg));
                break;
              default:
                toast.error(t.errDefault(file.name, errorMsg));
            }
          }
        } catch (error) {
          toast.error(t.errDefault(file.name, error?.message ?? ''));
        }
      }

      setUploadedFilesNum(uploadedFilesNum + successCount);
      toast.success(t.toastUploadSuccess(successCount));

    } catch (error) {
      console.error('Upload failed:', error);
      toast.error(t.errDefault('', error?.message ?? ''));
    } finally {
      setUploading(false);
    }
  };


  const handlePaste = (event) => {
    const clipboardItems = event.clipboardData.items;

    for (let i = 0; i < clipboardItems.length; i++) {
      const item = clipboardItems[i];
      if (item.kind === 'file' && item.type.includes('image')) {
        const file = item.getAsFile();
        setSelectedFiles([...selectedFiles, file]);
        break; // 只處理第一個檔案
      }
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    const files = event.dataTransfer.files;

    if (files.length > 0) {
      const filteredFiles = Array.from(files).filter(file => !selectedFiles.find(selFile => selFile.name === file.name));
      setSelectedFiles([...selectedFiles, ...filteredFiles]);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
  };

  // 依圖片數量動態計算容器高度
  const calculateMinHeight = () => {
    const rows = Math.ceil(selectedFiles.length / 4);
    return `${rows * 100}px`;
  };

  // 點擊圖片放大檢視
  const handleImageClick = (index) => {

    if (selectedFiles[index].type.startsWith('image/')) {
      setBoxtype("img");
    } else if (selectedFiles[index].type.startsWith('video/')) {
      setBoxtype("video");
    } else {
      setBoxtype("other");
    }

    setSelectedImage(URL.createObjectURL(selectedFiles[index]));
  };

  const handleCloseImage = () => {
    setSelectedImage(null);
  };

  const handleRemoveImage = (index) => {
    const updatedFiles = selectedFiles.filter((_, idx) => idx !== index);
    setSelectedFiles(updatedFiles);
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.toastCopySuccess);
    } catch (err) {
      toast.error(t.toastCopyFail)
    }
  };

  const handleCopyCode = async () => {
    const codeElements = parentRef.current.querySelectorAll('code');
    const values = Array.from(codeElements).map(code => code.textContent);
    try {
      await navigator.clipboard.writeText(values.join("\n"));
      toast.success(t.toastCopySuccess);

    } catch (error) {
      toast.error(t.toastCopyFail)
    }
  }

  const handlerenderImageClick = (imageUrl, type) => {
    setBoxtype(type);
    setSelectedImage(imageUrl);
  };


  const renderFile = (data, index) => {
    const fileUrl = data.url;
    if (data.type.startsWith('image/')) {
      return (
        <img
          key={`image-${index}`}
          src={data.url}
          alt={`Uploaded ${index}`}
          className="object-cover w-36 h-40 m-2"
          onClick={() => handlerenderImageClick(fileUrl, "img")}
        />
      );

    } else if (data.type.startsWith('video/')) {
      return (
        <video
          key={`video-${index}`}
          src={data.url}
          className="object-cover w-36 h-40 m-2"
          controls
          onClick={() => handlerenderImageClick(fileUrl, "video")}
        >
          Your browser does not support the video tag.
        </video>
      );

    } else {
      return (
        <img
          key={`image-${index}`}
          src={data.url}
          alt={`Uploaded ${index}`}
          className="object-cover w-36 h-40 m-2"
          onClick={() => handlerenderImageClick(fileUrl, "other")}
        />
      );
    }



  };


  const renderTabContent = () => {
    switch (activeTab) {
      case 'preview':
        return (
          <div className=" flex flex-col ">
            {uploadedImages.map((data, index) => (
              <div key={index} className="m-2 rounded-2xl ring-offset-2 ring-2  ring-slate-100 flex flex-row ">
                {renderFile(data, index)}
                <div className="flex flex-col justify-center w-4/5">
                  {[
                    { text: data.url, onClick: () => handleCopy(data.url) },
                    { text: `![${data.name}](${data.url})`, onClick: () => handleCopy(`![${data.name}](${data.url})`) },
                    { text: `<a href="${data.url}" target="_blank"><img src="${data.url}"></a>`, onClick: () => handleCopy(`<a href="${data.url}" target="_blank"><img src="${data.url}"></a>`) },
                    { text: `[img]${data.url}[/img]`, onClick: () => handleCopy(`[img]${data.url}[/img]`) },
                  ].map((item, i) => (
                    <input
                      key={`input-${i}`}
                      readOnly
                      value={item.text}
                      onClick={item.onClick}
                      className="px-3 my-1 py-2 border border-gray-300 rounded-lg bg-white text-sm text-gray-800 focus:outline-none placeholder-gray-400"
                    />
                  ))}
                </div>
              </div>

            ))}
          </div>
        );
      case 'htmlLinks':
        return (
          <div ref={parentRef} className=" p-4 bg-slate-100  " onClick={handleCopyCode}>
            {uploadedImages.map((data, index) => (
              <div key={index} className="mb-2 ">
                <code className=" w-2 break-all">{`<img src="${data.url}" alt="${data.name}" />`}</code>
              </div>
            ))}
          </div >
        );
      case 'markdownLinks':
        return (
          <div ref={parentRef} className=" p-4 bg-slate-100  " onClick={handleCopyCode}>
            {uploadedImages.map((data, index) => (
              <div key={index} className="mb-2">
                <code className=" w-2 break-all">{`![${data.name}](${data.url})`}</code>
              </div>
            ))}
          </div>
        );
      case 'bbcodeLinks':
        return (
          <div ref={parentRef} className=" p-4 bg-slate-100  " onClick={handleCopyCode}>
            {uploadedImages.map((data, index) => (
              <div key={index} className="mb-2">
                <code className=" w-2 break-all">{`[img]${data.url}[/img]`}</code>
              </div>
            ))}
          </div>
        );
      case 'viewLinks':
        return (
          <div ref={parentRef} className=" p-4 bg-slate-100  " onClick={handleCopyCode}>
            {uploadedImages.map((data, index) => (
              <div key={index} className="mb-2">
                <code className=" w-2 break-all">{`${data.url}`}</code>
              </div>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  const handleSelectChange = (e) => {
    setSelectedOption(e.target.value);
  };


  const handleSignOut = () => {
    signOut({ callbackUrl: '/' });
  };

  const renderButton = () => {
    if (!isAuthapi) {
      return (
        <Link href="/login">
          <LoginButton>{t.login}</LoginButton>
        </Link>
      );
    }
    switch (Loginuser) {
      case 'user':
        return <LoginButton onClick={handleSignOut}>{t.logout}</LoginButton>;
      case 'admin':
        return (
          <Link href="/admin">
            <LoginButton>{t.manage}</LoginButton>
          </Link>
        );
      default:
        return (
          <Link href="/login">
            <LoginButton>{t.login}</LoginButton>
          </Link>
        );
    }
  };


  return (
    <main className=" overflow-auto h-full flex w-full min-h-screen flex-col items-center justify-between">
      <header className="fixed top-0 h-[50px] left-0 w-full border-b bg-white flex z-50 justify-center items-center">
        <nav className="flex justify-between items-center w-full max-w-4xl px-4">{t.siteName}</nav>
        {/* 語系切換按鈕：zh-TW <-> en */}
        <button
          onClick={() => setLang(lang === 'zh-TW' ? 'en' : 'zh-TW')}
          className="px-3 py-1 mx-2 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-100"
        >
          {t.langToggle}
        </button>
        {renderButton()}
      </header>
      <div className="mt-[60px] w-9/10 sm:w-9/10 md:w-9/10 lg:w-9/10 xl:w-3/5 2xl:w-2/3">

        <div className="flex flex-row">
          <div className="flex flex-col">
            <div className="text-gray-800 text-lg">{t.uploadTitle}
            </div>
            <div className="mb-4 text-sm text-gray-500">
              {t.uploadHint(Total, IP)}
            </div>
          </div>
          <div className="flex  flex-col sm:flex-col   md:w-auto lg:flex-row xl:flex-row  2xl:flex-row  mx-auto items-center  ">
            <span className=" text-lg sm:text-sm   md:text-sm lg:text-xl xl:text-xl  2xl:text-xl">{t.uploadApi}</span>
            <select
              value={selectedOption}
              onChange={handleSelectChange}
              className="text-lg p-2 border  rounded text-center w-auto sm:w-auto md:w-auto lg:w-auto xl:w-auto  2xl:w-36">
              <option value="tg" >{t.optTg}</option>
              <option value="tgchannel">{t.optTgChannel}</option>
              <option value="r2">{t.optR2}</option>
              <option value="58img">{t.opt58img}</option>

            </select>
          </div>


        </div>
        <div
          className="border-2 border-dashed border-slate-400 rounded-md relative"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onPaste={handlePaste}
          style={{ minHeight: calculateMinHeight() }}
        >
          <div className="flex flex-wrap gap-3 min-h-[240px]">
            <LoadingOverlay loading={uploading} />
            {selectedFiles.map((file, index) => (
              <div key={index} className="relative rounded-2xl w-44 h-48 ring-offset-2 ring-2  mx-3 my-3 flex flex-col items-center">
                <div className="relative w-36 h-36 " onClick={() => handleImageClick(index)}>
                  {file.type.startsWith('image/') && (
                    <Image
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${file.name}`}
                      fill={true}
                    />
                  )}
                  {file.type.startsWith('video/') && (
                    <video
                      src={URL.createObjectURL(file)}
                      controls
                      className="w-full h-full"
                    />
                  )}
                  {!file.type.startsWith('image/') && !file.type.startsWith('video/') && (
                    <div className="flex items-center justify-center w-full h-full bg-gray-200 text-gray-700">
                      <p>{file.name}</p>
                    </div>
                  )}
                </div>
                <div className="flex flex-row items-center  justify-center w-full mt-3">
                  <button
                    className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center cursor-pointer mx-2"
                    onClick={() => handleImageClick(index)}
                  >
                    <FontAwesomeIcon icon={faSearchPlus} />
                  </button>
                  <button
                    className="bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center cursor-pointer mx-2"
                    onClick={() => handleRemoveImage(index)}
                  >
                    <FontAwesomeIcon icon={faTrashAlt} />
                  </button>
                  <button
                    className="bg-green-500 text-white rounded-full w-6 h-6 flex items-center justify-center cursor-pointer mx-2"

                    onClick={() => handleUpload(file)}
                  >
                    <FontAwesomeIcon icon={faUpload} />
                  </button>
                </div>
              </div>
            ))}


            {selectedFiles.length === 0 && (
              <div className="absolute -z-10 left-0 top-0 w-full h-full flex items-center justify-center">

                <div className="text-gray-500">

                  {t.dragHint}
                </div>
              </div>
            )}

          </div>
        </div>
        <div className="w-full rounded-md shadow-sm overflow-hidden mt-4 grid grid-cols-8">
          <div className="md:col-span-1 col-span-8">
            <label
              htmlFor="file-upload"
              className="w-full h-10 bg-blue-500 cursor-pointer flex items-center justify-center text-white"
            >
              <FontAwesomeIcon icon={faImages} style={{ width: '20px', height: '20px' }} className="mr-2" />
              {t.chooseImages}
            </label>
            <input
              id="file-upload"
              type="file"
              className="hidden"
              onChange={handleFileChange}
              multiple
            />
          </div>
          <div className="md:col-span-5 col-span-8">
            <div className="w-full h-10 bg-slate-200 leading-10 px-4 text-center md:text-left">
              {t.selectedCount(selectedFiles.length, getTotalSizeInMB(selectedFiles))}
            </div>
          </div>
          <div className="md:col-span-1 col-span-3">
            <div
              className="w-full bg-red-500 cursor-pointer h-10 flex items-center justify-center text-white"
              onClick={handleClear}
            >
              <FontAwesomeIcon icon={faTrashAlt} style={{ width: '20px', height: '20px' }} className="mr-2" />
              {t.clear}
            </div>
          </div>
          <div className="md:col-span-1 col-span-5">
            <div
              className={`w-full bg-green-500 cursor-pointer h-10 flex items-center justify-center text-white ${uploading ? 'pointer-events-none opacity-50' : ''}`}

              onClick={() => handleUpload()}
            >
              <FontAwesomeIcon icon={faUpload} style={{ width: '20px', height: '20px' }} className="mr-2" />
              {t.upload}
            </div>
          </div>
        </div>


        <ToastContainer />
        <div className="w-full mt-4 min-h-[200px] mb-[60px] ">

          {
            uploadedImages.length > 0 && (<>
              <div className="flex flex-wrap gap-3 mb-4 border-b border-gray-300 ">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`px-4 py-2 ${activeTab === 'preview' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                  {t.tabPreview}
                </button>
                <button
                  onClick={() => setActiveTab('htmlLinks')}
                  className={`px-4 py-2 ${activeTab === 'htmlLinks' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                  {t.tabHtml}
                </button>
                <button
                  onClick={() => setActiveTab('markdownLinks')}
                  className={`px-4 py-2 ${activeTab === 'markdownLinks' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                  {t.tabMarkdown}
                </button>
                <button
                  onClick={() => setActiveTab('bbcodeLinks')}
                  className={`px-4 py-2 ${activeTab === 'bbcodeLinks' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                  {t.tabBbcode}
                </button>
                <button
                  onClick={() => setActiveTab('viewLinks')}
                  className={`px-4 py-2 ${activeTab === 'viewLinks' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                  {t.tabLinks}
                </button>
              </div>
              {renderTabContent()}
            </>
            )
          }
        </div>

      </div>
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={handleCloseImage}>
          <div className="relative flex flex-col items-center justify-between">
            <button
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center"
              onClick={handleCloseImage}
            >
              &times;
            </button>

            {boxType === "img" ? (
              <img
                src={selectedImage}
                alt="Selected"
                width={500}
                height={500}
                className="object-cover w-9/10  h-auto rounded-lg"
              />
            ) : boxType === "video" ? (
              <video
                src={selectedImage}
                width={500}
                height={500}
                className="object-cover w-9/10  h-auto rounded-lg"
                controls
              />
            ) : boxType === "other" ? (
              <div className="p-4 bg-white text-black rounded">
                <p>{t.unsupportedType}</p>
              </div>
            ) : (
              <div>{t.unknownType}</div>
            )}
          </div>

        </div>

      )}

      <div className="fixed inset-x-0 bottom-0 h-[50px] bg-slate-200  w-full  flex  z-50 justify-center items-center ">
        <Footer />
      </div>
    </main>
  );
}
