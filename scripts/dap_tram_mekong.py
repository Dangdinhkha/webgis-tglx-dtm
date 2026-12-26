import json
# Đập thủy điện lưu vực Mê Công (dòng chính + nhánh lớn)
# (ten, ten_en, x, y, quoc_gia, song, MW, nam, vi_tri_src, acc)
D=[
("Thủy điện Xayaburi","Xayaburi",101.8188,19.2447,"Lào","Dòng chính Mê Công",1285,"2019","OSM","chính xác"),
("Thủy điện Don Sahong","Don Sahong",105.9560,13.9439,"Lào","Dòng chính Mê Công (nhánh Hou Sahong)",260,"2019","OSM","chính xác"),
("Thủy điện Luang Prabang","Luang Prabang",102.1863,20.0716,"Lào","Dòng chính Mê Công",1460,"đang xây dựng","OSM","chính xác"),
("Thủy điện Hạ Sesan 2","Lower Sesan 2",106.2555,13.5478,"Campuchia","Sông Sesan – Srepok",400,"2018","OSM","chính xác"),
("Thủy điện Nam Theun 2","Nam Theun 2",104.9526,17.9974,"Lào","Sông Nam Theun",1075,"2010","OSM","chính xác"),
("Thủy điện Theun-Hinboun","Theun-Hinboun",104.5625,18.2610,"Lào","Sông Nam Theun / Hinboun",500,"1998 (mở rộng 2012)","OSM","chính xác"),
("Thủy điện Nam Ngum 1","Nam Ngum 1",102.5478,18.5303,"Lào","Sông Nam Ngum",155,"1971","OSM","chính xác"),
("Đập Pak Mun","Pak Mun",105.4684,15.2820,"Thái Lan","Sông Mun",136,"1994","OSM","chính xác"),
("Đập Sirindhorn","Sirindhorn",105.4278,15.2059,"Thái Lan","Sông Lam Dom Noi (nhánh Mun)",36,"1971","OSM","chính xác"),
("Đập Ubol Ratana","Ubol Ratana",102.6186,16.7746,"Thái Lan","Sông Pong (nhánh Chi)",25,"1966","OSM","chính xác"),
("Thủy điện Yaly","Yali",107.8310,14.2318,"Việt Nam","Sông Sê San",720,"2001","OSM","chính xác"),
("Thủy điện Sê San 3","Sesan 3",107.7218,14.2157,"Việt Nam","Sông Sê San",260,"2006","OSM","chính xác"),
("Thủy điện Sê San 3A","Sesan 3A",107.6577,14.1065,"Việt Nam","Sông Sê San",108,"2007","OSM","chính xác"),
("Thủy điện Sê San 4","Sesan 4",107.4939,13.9721,"Việt Nam","Sông Sê San",360,"2010","OSM","chính xác"),
("Thủy điện Buôn Kuốp","Buon Kuop",107.9256,12.5252,"Việt Nam","Sông Srêpốk",280,"2009","OSM","chính xác"),
("Thủy điện Nọa Trát Độ","Nuozhadu",100.4301,22.6377,"Trung Quốc","Lan Thương (thượng nguồn Mê Công)",5850,"2014","OSM","chính xác"),
("Thủy điện Tiểu Loan","Xiaowan",100.091,24.705,"Trung Quốc","Lan Thương",4200,"2010","tài liệu (chưa có trên OSM)","gần đúng"),
("Thủy điện Cảnh Hồng","Jinghong",100.771,22.051,"Trung Quốc","Lan Thương",1750,"2009","tài liệu (chưa có trên OSM)","gần đúng"),
("Thủy điện Mạn Loan","Manwan",100.448,24.624,"Trung Quốc","Lan Thương",1670,"1995","tài liệu (chưa có trên OSM)","gần đúng"),
("Thủy điện Đại Triều Sơn","Dachaoshan",100.371,24.025,"Trung Quốc","Lan Thương",1350,"2003","tài liệu (chưa có trên OSM)","gần đúng"),
("Thủy điện Củng Quả Kiều","Gongguoqiao",99.3351,25.5858,"Trung Quốc","Lan Thương",900,"2012","OSM","chính xác"),
("Thủy điện Miêu Vĩ","Miaowei",99.1651,25.8548,"Trung Quốc","Lan Thương",1400,"2017","OSM","chính xác"),
]
F=[{"type":"Feature","properties":{"ten":a,"ten_en":b,"quoc_gia":q,"song":s,"cong_suat_MW":mw,"nam_van_hanh":y,"nguon_vi_tri":src,"vi_tri":acc,"dong_chinh": ('Dòng chính' in s or 'Lan Thương' in s)},"geometry":{"type":"Point","coordinates":[x,yy]}} for a,b,x,yy,q,s,mw,y,src,acc in D]
fc={"type":"FeatureCollection","features":F}
open('dap_thuong_nguon.geojson','w').write(json.dumps(fc,ensure_ascii=False))
open('dap_thuong_nguon.js','w').write('window.DATA=window.DATA||{};DATA["dap_thuong_nguon"]='+json.dumps(fc,ensure_ascii=False,separators=(',',':'))+';')
# Trạm thủy văn chính dòng Mê Công (Tram TV_MK_map.TAB)
S=[ # F1, x_file, y_file, area_file, ten_vn, quoc_gia, x_use, y_use, F_luu_vuc, note
("Chiange Saen",100.0834,20.2734,189000,"Chiang Saen","Thái Lan",100.0834,20.2734,189000,""),
("Luang Prabang",102.1367,19.8917,268000,"Luang Prabang","Lào",102.1367,19.8917,268000,""),
("Nong Khai",102.72,17.8767,302000,"Nong Khai","Thái Lan",102.72,17.8767,302000,""),
("Mukhdan",104.7367,16.54,391000,"Mukdahan","Thái Lan",104.7367,16.54,391000,""),
("Pakse",105.8,15.1167,545000,"Pakse","Lào",105.8,15.1167,545000,""),
("Stung Treng",106.0164,13.545,None,"Stung Treng","Campuchia",106.0164,13.545,635000,"Tệp gốc thiếu diện tích; điểm vẽ trong tệp (105,9441; 13,5221) lệch ~8 km so với tọa độ thuộc tính, dùng tọa độ thuộc tính"),
("KomPong Cham",None,None,None,"Kampong Cham","Campuchia",105.4667,11.9833,660000,"Tệp gốc lệch cột (Area = 11,9092 là vĩ độ); điểm vẽ trong tệp (105,3875; 11,9092) cách thị xã ~10 km, dùng tọa độ tham khảo MRC (gần đúng)"),
("Kratie",None,None,None,"Kratie","Campuchia",106.0167,12.4833,646000,"Tệp gốc lệch cột; điểm vẽ trong tệp (105,9812; 12,2612) cách thị xã Kratie ~25 km về phía nam, dùng tọa độ tham khảo MRC (gần đúng)"),
]
F=[]
for i,(f1,xf,yf,af,vn,qg,x,y,A,note) in enumerate(S):
    F.append({"type":"Feature","properties":{"F1":f1,"ten":vn,"quoc_gia":qg,"song":"Dòng chính Mê Công","loai_tram":"Thủy văn (mực nước, lưu lượng)","mang_luoi":"Mạng lưới trạm thủy văn dòng chính của Ủy hội sông Mê Công (MRC)","dt_luu_vuc_km2":A,"dt_tep_goc":af,"kd_tep_goc":xf,"vd_tep_goc":yf,"thu_tu":i+1,"ghi_chu":note},"geometry":{"type":"Point","coordinates":[x,y]}})
fc={"type":"FeatureCollection","features":F}
open('tram_mekong.geojson','w').write(json.dumps(fc,ensure_ascii=False))
open('tram_mekong.js','w').write('window.DATA=window.DATA||{};DATA["tram_mekong"]='+json.dumps(fc,ensure_ascii=False,separators=(',',':'))+';')
print('ok')
