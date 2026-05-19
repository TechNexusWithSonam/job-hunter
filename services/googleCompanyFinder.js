/**
 * Company Finder - discovers software company websites via a curated seed list
 * and Puppeteer-based DuckDuckGo search (handles JS-rendered pages).
 */
const { delay } = require('../utils/delay');

// Curated seed list of Indian IT companies with city tags
// city: null = national / multi-city company
const SEED_COMPANIES = [
  // National / multi-city large companies
  { url: 'https://www.thoughtworks.com', companyName: 'ThoughtWorks', city: null },
  { url: 'https://www.capgemini.com', companyName: 'Capgemini', city: null },
  { url: 'https://www.wipro.com', companyName: 'Wipro', city: null },
  { url: 'https://www.hcltech.com', companyName: 'HCL Technologies', city: null },
  { url: 'https://www.mphasis.com', companyName: 'Mphasis', city: null },
  { url: 'https://www.hexaware.com', companyName: 'Hexaware', city: null },
  { url: 'https://www.mindtree.com', companyName: 'Mindtree', city: null },
  { url: 'https://www.persistent.com', companyName: 'Persistent Systems', city: null },
  { url: 'https://www.zensar.com', companyName: 'Zensar', city: null },
  { url: 'https://www.cyient.com', companyName: 'Cyient', city: null },
  { url: 'https://www.birlasoft.com', companyName: 'Birlasoft', city: null },
  { url: 'https://www.mastech.com', companyName: 'Mastech', city: null },
  { url: 'https://www.ltimindtree.com', companyName: 'LTIMindtree', city: null },
  { url: 'https://www.niit-tech.com', companyName: 'NIIT Technologies', city: null },
  { url: 'https://www.firstsource.com', companyName: 'Firstsource', city: null },
  { url: 'https://www.kpit.com', companyName: 'KPIT Technologies', city: null },
  { url: 'https://www.kellton.com', companyName: 'Kellton Tech', city: null },
  { url: 'https://www.datamatics.com', companyName: 'Datamatics', city: null },
  { url: 'https://www.3isoftware.com', companyName: '3i Infotech', city: null },
  { url: 'https://www.sonata-software.com', companyName: 'Sonata Software', city: null },
  { url: 'https://www.saksoft.com', companyName: 'Saksoft', city: null },
  { url: 'https://www.tanlaplatforms.com', companyName: 'Tanla Platforms', city: null },
  { url: 'https://www.happiest.minds.com', companyName: 'Happiest Minds', city: null },
  { url: 'https://www.cigniti.com', companyName: 'Cigniti', city: null },
  { url: 'https://www.tataelxsi.com', companyName: 'Tata Elxsi', city: null },
  { url: 'https://www.nagarro.com', companyName: 'Nagarro', city: null },
  { url: 'https://www.publicissapient.com', companyName: 'Publicis Sapient', city: null },
  { url: 'https://www.epam.com', companyName: 'EPAM Systems', city: null },
  { url: 'https://www.globant.com', companyName: 'Globant', city: null },
  { url: 'https://www.endava.com', companyName: 'Endava', city: null },
  { url: 'https://www.nearform.com', companyName: 'NearForm', city: null },
  { url: 'https://www.softwire.com', companyName: 'Softwire', city: null },
  { url: 'https://www.clarabridge.com', companyName: 'Clarabridge', city: null },
  { url: 'https://www.simform.com', companyName: 'Simform', city: null },
  { url: 'https://www.bacancy.com', companyName: 'Bacancy Technology', city: null },
  { url: 'https://www.azilen.com', companyName: 'Azilen Technologies', city: null },
  { url: 'https://www.rlogical.com', companyName: 'RLogical Techsoft', city: null },
  { url: 'https://www.inexture.com', companyName: 'Inexture Solutions', city: null },
  { url: 'https://www.ominfotech.com', companyName: 'OminFotech', city: null },
  { url: 'https://www.webmobtech.com', companyName: 'WebMob Technologies', city: null },
  { url: 'https://www.technovert.com', companyName: 'Technovert', city: null },
  { url: 'https://www.ilink-systems.com', companyName: 'iLink Systems', city: null },
  { url: 'https://www.cybage.com', companyName: 'Cybage', city: null },
  { url: 'https://www.softura.com', companyName: 'Softura', city: null },
  { url: 'https://www.harbinger-systems.com', companyName: 'Harbinger Systems', city: null },
  { url: 'https://www.bluealtair.com', companyName: 'Blue Altair', city: null },
  { url: 'https://www.quantiphi.com', companyName: 'Quantiphi', city: null },
  { url: 'https://www.sigmoid.com', companyName: 'Sigmoid', city: null },
  { url: 'https://www.mu-sigma.com', companyName: 'Mu Sigma', city: null },
  { url: 'https://www.crayon.com', companyName: 'Crayon', city: null },
  { url: 'https://www.xoriant.com', companyName: 'Xoriant', city: null },

  // Bangalore
  { url: 'https://www.infosys.com', companyName: 'Infosys', city: 'Bangalore' },
  { url: 'https://www.tcs.com', companyName: 'TCS', city: 'Bangalore' },
  { url: 'https://www.accenture.com', companyName: 'Accenture', city: 'Bangalore' },
  { url: 'https://www.ibm.com/in-en', companyName: 'IBM India', city: 'Bangalore' },
  { url: 'https://www.oracle.com/in', companyName: 'Oracle India', city: 'Bangalore' },
  { url: 'https://www.sap.com/india', companyName: 'SAP India', city: 'Bangalore' },
  { url: 'https://www.flipkart.com', companyName: 'Flipkart', city: 'Bangalore' },
  { url: 'https://www.myntra.com', companyName: 'Myntra', city: 'Bangalore' },
  { url: 'https://www.swiggy.com', companyName: 'Swiggy', city: 'Bangalore' },
  { url: 'https://www.byju.com', companyName: "BYJU'S", city: 'Bangalore' },
  { url: 'https://www.razorpay.com', companyName: 'Razorpay', city: 'Bangalore' },
  { url: 'https://www.freshworks.com', companyName: 'Freshworks', city: 'Bangalore' },
  { url: 'https://www.ninjacart.com', companyName: 'Ninjacart', city: 'Bangalore' },
  { url: 'https://www.ola.com', companyName: 'Ola', city: 'Bangalore' },
  { url: 'https://www.browserstack.com', companyName: 'BrowserStack', city: 'Bangalore' },
  { url: 'https://www.mindtickle.com', companyName: 'Mindtickle', city: 'Bangalore' },
  { url: 'https://www.chargebee.com', companyName: 'Chargebee', city: 'Bangalore' },
  { url: 'https://www.hashedin.com', companyName: 'HashedIn by Deloitte', city: 'Bangalore' },
  { url: 'https://www.sprinklr.com', companyName: 'Sprinklr', city: 'Bangalore' },
  { url: 'https://www.unacademy.com', companyName: 'Unacademy', city: 'Bangalore' },
  { url: 'https://www.meesho.com', companyName: 'Meesho', city: 'Bangalore' },
  { url: 'https://www.cred.club', companyName: 'CRED', city: 'Bangalore' },
  { url: 'https://www.khatabook.com', companyName: 'Khatabook', city: 'Bangalore' },
  { url: 'https://www.darwinbox.com', companyName: 'Darwinbox', city: 'Bangalore' },
  { url: 'https://www.leadsquared.com', companyName: 'LeadSquared', city: 'Bangalore' },
  { url: 'https://www.exotel.com', companyName: 'Exotel', city: 'Bangalore' },
  { url: 'https://www.eka.care', companyName: 'Eka Care', city: 'Bangalore' },
  { url: 'https://www.postman.com', companyName: 'Postman', city: 'Bangalore' },
  { url: 'https://www.sigmoid.com', companyName: 'Sigmoid Analytics', city: 'Bangalore' },
  { url: 'https://www.capillarytech.com', companyName: 'Capillary Technologies', city: 'Bangalore' },

  // Hyderabad
  { url: 'https://www.cyient.com', companyName: 'Cyient', city: 'Hyderabad' },
  { url: 'https://www.infotech.com', companyName: 'Infotech', city: 'Hyderabad' },
  { url: 'https://www.microsoft.com/en-in', companyName: 'Microsoft India', city: 'Hyderabad' },
  { url: 'https://www.google.co.in', companyName: 'Google India', city: 'Hyderabad' },
  { url: 'https://www.amazon.in', companyName: 'Amazon India', city: 'Hyderabad' },
  { url: 'https://www.niit.com', companyName: 'NIIT', city: 'Hyderabad' },
  { url: 'https://www.cyient.com', companyName: 'Cyient', city: 'Hyderabad' },
  { url: 'https://www.majesco.com', companyName: 'Majesco', city: 'Hyderabad' },
  { url: 'https://www.suryoday.com', companyName: 'Suryoday', city: 'Hyderabad' },
  { url: 'https://www.genpact.com', companyName: 'Genpact', city: 'Hyderabad' },
  { url: 'https://www.mufg.jp/english', companyName: 'MUFG Bank Tech', city: 'Hyderabad' },
  { url: 'https://www.zuora.com', companyName: 'Zuora', city: 'Hyderabad' },
  { url: 'https://www.factset.com', companyName: 'FactSet', city: 'Hyderabad' },
  { url: 'https://www.zs.com', companyName: 'ZS Associates', city: 'Hyderabad' },
  { url: 'https://www.infor.com', companyName: 'Infor', city: 'Hyderabad' },
  { url: 'https://www.opentext.com', companyName: 'OpenText', city: 'Hyderabad' },
  { url: 'https://www.deloitte.com/in', companyName: 'Deloitte India', city: 'Hyderabad' },
  { url: 'https://www.conduent.com', companyName: 'Conduent', city: 'Hyderabad' },
  { url: 'https://www.qualcomm.com', companyName: 'Qualcomm India', city: 'Hyderabad' },
  { url: 'https://www.xenonstack.com', companyName: 'XenonStack', city: 'Hyderabad' },

  // Noida / Delhi NCR
  { url: 'https://www.hcl.com', companyName: 'HCL', city: 'Noida' },
  { url: 'https://www.newgen.co', companyName: 'Newgen Software', city: 'Noida' },
  { url: 'https://www.infoedge.in', companyName: 'Info Edge (Naukri)', city: 'Noida' },
  { url: 'https://www.naukri.com', companyName: 'Naukri.com', city: 'Noida' },
  { url: 'https://www.snapdeal.com', companyName: 'Snapdeal', city: 'Noida' },
  { url: 'https://www.paytm.com', companyName: 'Paytm', city: 'Noida' },
  { url: 'https://www.juststransact.com', companyName: 'JustTransact', city: 'Noida' },
  { url: 'https://www.bigbasket.com', companyName: 'BigBasket', city: 'Noida' },
  { url: 'https://www.shopclues.com', companyName: 'ShopClues', city: 'Noida' },
  { url: 'https://www.sapient.com', companyName: 'Sapient', city: 'Noida' },
  { url: 'https://www.adobe.com/in', companyName: 'Adobe India', city: 'Noida' },
  { url: 'https://www.samsung.com/in', companyName: 'Samsung R&D India', city: 'Noida' },
  { url: 'https://www.logicladder.com', companyName: 'LogicLadder', city: 'Noida' },
  { url: 'https://www.yodlee.com', companyName: 'Yodlee', city: 'Noida' },
  { url: 'https://www.tekion.com', companyName: 'Tekion Corp', city: 'Noida' },
  { url: 'https://www.xebia.com', companyName: 'Xebia', city: 'Noida' },
  { url: 'https://www.niveus.co', companyName: 'Niveus Solutions', city: 'Noida' },
  { url: 'https://www.mobikwik.com', companyName: 'MobiKwik', city: 'Gurugram' },
  { url: 'https://www.zomato.com', companyName: 'Zomato', city: 'Gurugram' },
  { url: 'https://www.policybazaar.com', companyName: 'PolicyBazaar', city: 'Gurugram' },
  { url: 'https://www.delhivery.com', companyName: 'Delhivery', city: 'Gurugram' },
  { url: 'https://www.nestaway.com', companyName: 'Nestaway', city: 'Gurugram' },
  { url: 'https://www.makemytrip.com', companyName: 'MakeMyTrip', city: 'Gurugram' },
  { url: 'https://www.lenskart.com', companyName: 'Lenskart', city: 'Gurugram' },
  { url: 'https://www.oyo.com', companyName: 'OYO', city: 'Gurugram' },
  { url: 'https://www.cars24.com', companyName: 'Cars24', city: 'Gurugram' },
  { url: 'https://www.udaan.com', companyName: 'Udaan', city: 'Gurugram' },
  { url: 'https://www.druva.com', companyName: 'Druva', city: 'Gurugram' },
  { url: 'https://www.gartner.com', companyName: 'Gartner India', city: 'Gurugram' },
  { url: 'https://www.americanexpress.com', companyName: 'American Express Tech', city: 'Gurugram' },

  // Pune
  { url: 'https://www.synechron.com', companyName: 'Synechron', city: 'Pune' },
  { url: 'https://www.tata.com', companyName: 'Tata Technologies', city: 'Pune' },
  { url: 'https://www.cummins.com', companyName: 'Cummins India Tech', city: 'Pune' },
  { url: 'https://www.cumminsdigital.com', companyName: 'Cummins Digital', city: 'Pune' },
  { url: 'https://www.quickheal.com', companyName: 'Quick Heal Technologies', city: 'Pune' },
  { url: 'https://www.vertiv.com', companyName: 'Vertiv', city: 'Pune' },
  { url: 'https://www.primus.com', companyName: 'Primus Solutions', city: 'Pune' },
  { url: 'https://www.coda.io', companyName: 'Coda', city: 'Pune' },
  { url: 'https://www.verizon.com', companyName: 'Verizon India', city: 'Pune' },
  { url: 'https://www.barclays.in', companyName: 'Barclays Technology', city: 'Pune' },
  { url: 'https://www.bmc.com', companyName: 'BMC Software', city: 'Pune' },
  { url: 'https://www.pega.com', companyName: 'Pegasystems', city: 'Pune' },
  { url: 'https://www.tibco.com', companyName: 'TIBCO Software', city: 'Pune' },
  { url: 'https://www.hsbc.com', companyName: 'HSBC Technology India', city: 'Pune' },
  { url: 'https://www.forcepoint.com', companyName: 'Forcepoint', city: 'Pune' },
  { url: 'https://www.zendesk.com', companyName: 'Zendesk India', city: 'Pune' },
  { url: 'https://www.appinventiv.com', companyName: 'Appinventiv', city: 'Pune' },
  { url: 'https://www.harbinger-systems.com', companyName: 'Harbinger Systems', city: 'Pune' },
  { url: 'https://www.cybage.com', companyName: 'Cybage Software', city: 'Pune' },
  { url: 'https://www.kpit.com', companyName: 'KPIT Technologies', city: 'Pune' },

  // Mumbai
  { url: 'https://www.reliance.com', companyName: 'Reliance Jio', city: 'Mumbai' },
  { url: 'https://www.tcs.com', companyName: 'TCS Mumbai', city: 'Mumbai' },
  { url: 'https://www.techprocess.co.in', companyName: 'TechProcess', city: 'Mumbai' },
  { url: 'https://www.nse-india.com', companyName: 'NSE IT', city: 'Mumbai' },
  { url: 'https://www.intterra.com', companyName: 'Intterra', city: 'Mumbai' },
  { url: 'https://www.mastek.com', companyName: 'Mastek', city: 'Mumbai' },
  { url: 'https://www.3i-infotech.com', companyName: '3i Infotech', city: 'Mumbai' },
  { url: 'https://www.nucleus-software.com', companyName: 'Nucleus Software', city: 'Mumbai' },
  { url: 'https://www.nttdata.com/in', companyName: 'NTT Data India', city: 'Mumbai' },
  { url: 'https://www.mckinsey.com', companyName: 'McKinsey Global Services', city: 'Mumbai' },
  { url: 'https://www.fis-india.com', companyName: 'FIS India', city: 'Mumbai' },
  { url: 'https://www.jio.com', companyName: 'Jio Platforms', city: 'Mumbai' },
  { url: 'https://www.instamojo.com', companyName: 'Instamojo', city: 'Mumbai' },
  { url: 'https://www.kotak.com', companyName: 'Kotak Mahindra IT', city: 'Mumbai' },
  { url: 'https://www.ltts.com', companyName: 'L&T Technology Services', city: 'Mumbai' },

  // Chennai
  { url: 'https://www.zoho.com', companyName: 'Zoho Corporation', city: 'Chennai' },
  { url: 'https://www.freshdeskchennai.com', companyName: 'Freshdesk', city: 'Chennai' },
  { url: 'https://www.chargebee.com', companyName: 'Chargebee', city: 'Chennai' },
  { url: 'https://www.ramco.com', companyName: 'Ramco Systems', city: 'Chennai' },
  { url: 'https://www.caterpillar.com', companyName: 'Caterpillar India', city: 'Chennai' },
  { url: 'https://www.hexaware.com', companyName: 'Hexaware', city: 'Chennai' },
  { url: 'https://www.mphasis.com', companyName: 'Mphasis Chennai', city: 'Chennai' },
  { url: 'https://www.dxc.com/in', companyName: 'DXC Technology India', city: 'Chennai' },
  { url: 'https://www.cognizant.com', companyName: 'Cognizant', city: 'Chennai' },
  { url: 'https://www.tvs-e.in', companyName: 'TVS Electronics', city: 'Chennai' },
  { url: 'https://www.newgen.co', companyName: 'Newgen Software', city: 'Chennai' },
  { url: 'https://www.payoda.com', companyName: 'Payoda Technologies', city: 'Chennai' },
  { url: 'https://www.techafar.com', companyName: 'Techafar', city: 'Chennai' },
  { url: 'https://www.guidewire.com', companyName: 'Guidewire India', city: 'Chennai' },
  { url: 'https://www.trimble.com', companyName: 'Trimble India', city: 'Chennai' },

  // Kolkata
  { url: 'https://www.wipro.com', companyName: 'Wipro Kolkata', city: 'Kolkata' },
  { url: 'https://www.techm.com', companyName: 'Tech Mahindra Kolkata', city: 'Kolkata' },
  { url: 'https://www.accenture.com/in-en', companyName: 'Accenture Kolkata', city: 'Kolkata' },
  { url: 'https://www.igate.com', companyName: 'iGate', city: 'Kolkata' },
  { url: 'https://www.comviva.com', companyName: 'Comviva', city: 'Kolkata' },
  { url: 'https://www.rsplindia.com', companyName: 'RSPL Tech', city: 'Kolkata' },
  { url: 'https://www.ctsindia.com', companyName: 'CTS India', city: 'Kolkata' },
  { url: 'https://www.iifl.com', companyName: 'IIFL Technology', city: 'Kolkata' },

  // Ahmedabad / Surat / Vadodara
  { url: 'https://www.bacancy.com', companyName: 'Bacancy Technology', city: 'Ahmedabad' },
  { url: 'https://www.clarion-technologies.com', companyName: 'Clarion Technologies', city: 'Ahmedabad' },
  { url: 'https://www.radixweb.com', companyName: 'Radixweb', city: 'Ahmedabad' },
  { url: 'https://www.tataelxsi.com', companyName: 'Tata Elxsi Ahmedabad', city: 'Ahmedabad' },
  { url: 'https://www.sphinx-solution.com', companyName: 'Sphinx Solutions', city: 'Ahmedabad' },
  { url: 'https://www.valuecoders.com', companyName: 'ValueCoders', city: 'Noida' },
  { url: 'https://www.tatvasoft.com', companyName: 'TatvaSoft', city: 'Ahmedabad' },
  { url: 'https://www.brainvire.com', companyName: 'Brainvire', city: 'Ahmedabad' },
  { url: 'https://www.softprodigy.com', companyName: 'SoftProdigy', city: 'Chandigarh' },
  { url: 'https://www.credencys.com', companyName: 'Credencys Solutions', city: 'Ahmedabad' },
  { url: 'https://www.growthinkmedia.com', companyName: 'Growthink Media', city: 'Ahmedabad' },
  { url: 'https://www.icoderzsolutions.com', companyName: 'iCoderz Solutions', city: 'Ahmedabad' },
  { url: 'https://www.techgropse.com', companyName: 'Techgropse', city: 'Ahmedabad' },
  { url: 'https://www.webmobtech.com', companyName: 'WebMob Technologies', city: 'Ahmedabad' },
  { url: 'https://www.inexture.com', companyName: 'Inexture Solutions', city: 'Ahmedabad' },
  { url: 'https://www.concetto.com', companyName: 'Concetto Labs', city: 'Ahmedabad' },
  { url: 'https://www.azilen.com', companyName: 'Azilen Technologies', city: 'Ahmedabad' },
  { url: 'https://www.techcronus.com', companyName: 'TechCronus', city: 'Ahmedabad' },

  // Jaipur / Indore / Bhopal
  { url: 'https://www.cmsitservices.com', companyName: 'CMS IT Services', city: 'Jaipur' },
  { url: 'https://www.yudiz.com', companyName: 'Yudiz Solutions', city: 'Ahmedabad' },
  { url: 'https://www.nilesofttechnology.com', companyName: 'Nilesoft Technology', city: 'Jaipur' },
  { url: 'https://www.indiamart.com', companyName: 'IndiaMART', city: 'Noida' },
  { url: 'https://www.corevaluetech.com', companyName: 'CoreValue Tech', city: 'Jaipur' },
  { url: 'https://www.nagarro.com', companyName: 'Nagarro India', city: 'Jaipur' },
  { url: 'https://www.synoptek.com', companyName: 'Synoptek India', city: 'Indore' },
  { url: 'https://www.intelliswift.com', companyName: 'Intelliswift', city: 'Indore' },
  { url: 'https://www.csschopper.com', companyName: 'CSSChopper', city: 'Jaipur' },
  { url: 'https://www.sparxitsolutions.com', companyName: 'SparxIT Solutions', city: 'Noida' },
  { url: 'https://www.innofied.com', companyName: 'Innofied', city: 'Kolkata' },
  { url: 'https://www.mobisoft.co.in', companyName: 'Mobisoft Infotech', city: 'Ahmedabad' },
  { url: 'https://www.aglowid.com', companyName: 'Aglowid IT Solutions', city: 'Ahmedabad' },
  { url: 'https://www.addweb.in', companyName: 'AddWeb Solution', city: 'Ahmedabad' },

  // Chandigarh / Lucknow / Kochi
  { url: 'https://www.webenza.com', companyName: 'Webenza', city: 'Bangalore' },
  { url: 'https://www.emizentech.com', companyName: 'Emizentech', city: 'Jaipur' },
  { url: 'https://www.webvilleetech.com', companyName: 'Webvilleetech', city: 'Chandigarh' },
  { url: 'https://www.indianic.com', companyName: 'IndianIC', city: 'Ahmedabad' },
  { url: 'https://www.apptunix.com', companyName: 'Apptunix', city: 'Chandigarh' },
  { url: 'https://www.mobiloitte.com', companyName: 'Mobiloitte', city: 'Delhi' },
  { url: 'https://www.octal.com', companyName: 'Octal IT Solution', city: 'Jaipur' },
  { url: 'https://www.infosearch-bpo.com', companyName: 'InfoSearch BPO', city: 'Chennai' },
  { url: 'https://www.experion.com', companyName: 'Experion Technologies', city: 'Kochi' },
  { url: 'https://www.qburst.com', companyName: 'QBurst', city: 'Kochi' },
  { url: 'https://www.zyxware.com', companyName: 'Zyxware Technologies', city: 'Kochi' },
  { url: 'https://www.fingent.com', companyName: 'Fingent', city: 'Kochi' },
  { url: 'https://www.appsbee.com', companyName: 'AppsBee', city: 'Kochi' },
  { url: 'https://www.inapp.com', companyName: 'InApp', city: 'Kochi' },
];

// General India-wide queries
const DDG_QUERIES = [
  'small IT company India remote hiring developers contact email',
  'software startup India remote jobs careers HR email',
  'web development company India remote hiring fullstack developer',
  'IT services company India remote work contact HR email',
  'product startup India remote hiring react node developer email',
  'software company India work from home careers email',
];

// Indian cities preset list
const INDIA_CITIES = [
  'Noida', 'Gurugram', 'Bangalore', 'Hyderabad', 'Pune', 'Mumbai',
  'Delhi', 'Chennai', 'Kolkata', 'Jaipur', 'Ahmedabad', 'Indore',
  'Chandigarh', 'Lucknow', 'Kochi', 'Bhopal', 'Nagpur', 'Surat',
  'Coimbatore', 'Vadodara', 'Mysore', 'Thiruvananthapuram'
];

function buildLocationQueries(location) {
  return [
    `small IT company "${location}" India remote work HR email contact`,
    `software company "${location}" hiring remote developers email`,
    `IT startup "${location}" remote jobs careers contact HR`,
    `web development company "${location}" India remote hiring email`,
    `software company "${location}" hiring developers HR email`,
    `"${location}" IT company remote careers email recruitment`,
    `technology startup "${location}" India remote developer jobs contact`,
  ];
}

function extractDomain(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    const u = new URL(url.startsWith('http') ? url : 'https://' + url);
    return u.origin;
  } catch {
    return null;
  }
}

function deriveCompanyName(resultTitle, url) {
  const domain = extractDomain(url);
  const fromDomain = domain
    ? domain.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].split('.')[0]
    : '';
  const fromTitle = (resultTitle || '')
    .replace(/\s*[-|–—]\s*.*$/, '')
    .replace(/\s*\|\s*.*$/, '')
    .replace(/\s*Careers?.*$/i, '')
    .trim();
  if (fromTitle && fromTitle.length > 1 && fromTitle.length < 120) return fromTitle;
  if (fromDomain) return fromDomain.charAt(0).toUpperCase() + fromDomain.slice(1);
  return 'Company';
}

/**
 * Search DuckDuckGo using Puppeteer (handles JS rendering and bot detection better)
 */
async function searchDuckDuckGo(searchQuery, maxResults = 8) {
  let browser;
  try {
    const puppeteer = require('puppeteer');
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
      ],
    });
    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });

    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(searchQuery)}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });

    // Small wait for any redirects
    await delay(1500);

    const results = await page.evaluate((max) => {
      const items = [];
      const links = document.querySelectorAll('.result__a');
      for (const el of links) {
        if (items.length >= max) break;
        const href = el.getAttribute('href') || '';
        const title = el.textContent.trim();
        let actualUrl = href;
        try {
          const parsed = new URL('https://duckduckgo.com' + href);
          actualUrl = parsed.searchParams.get('uddg') || href;
        } catch (_) {}
        items.push({ url: actualUrl, title });
      }
      return items;
    }, maxResults);

    const filtered = [];
    const skipDomains = ['duckduckgo.com', 'google.com', 'youtube.com', 'facebook.com',
      'twitter.com', 'linkedin.com', 'wikipedia.org', 'reddit.com', 'instagram.com',
      'naukri.com', 'indeed.com', 'glassdoor.com', 'monster.com', 'shine.com',
      'simplyhired', 'jooble.org', 'timesjobs.com', 'fresherworld', 'instahyre.com',
      'foundit.in', 'apna.co', 'internshala.com', 'hirist.com', 'stackoverflow.com',
      'github.com', 'clutch.co', 'goodfirms.co', 'ambitionbox.com', 'quora.com'];
    for (const { url, title } of results) {
      const domain = extractDomain(url);
      if (domain && !skipDomains.some(d => domain.includes(d))) {
        filtered.push({ url: domain, title });
      }
    }
    return filtered;
  } catch (err) {
    console.warn(`DuckDuckGo Puppeteer search error for "${searchQuery}":`, err.message);
    return [];
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

/**
 * Find company websites: seed list (filtered by city) + DuckDuckGo supplement
 */
async function findCompanyWebsites(options = {}) {
  const {
    maxResultsPerQuery = 8,
    scrapeDelay = 1500,
    location = null,
    remoteFirst = true,
  } = options;

  const seen = new Set();
  const results = [];

  // 1. Seed companies — always include, filtered by city when location is given
  const seeds = location
    ? SEED_COMPANIES.filter(c => !c.city || c.city.toLowerCase() === location.toLowerCase())
    : SEED_COMPANIES;

  for (const c of seeds) {
    const domain = extractDomain(c.url);
    if (domain && !seen.has(domain)) {
      seen.add(domain);
      results.push({
        url: domain,
        companyName: c.companyName,
        resultTitle: c.companyName,
        city: c.city || location || null,
      });
    }
  }

  // 2. Build queries
  let queries = location ? buildLocationQueries(location) : [...DDG_QUERIES];
  if (remoteFirst && location) {
    queries = [
      `IT company "${location}" remote work from home hiring email`,
      `software startup "${location}" remote jobs HR contact`,
      ...queries
    ];
  } else if (remoteFirst && !location) {
    queries = [
      'IT company India remote work hiring developers email HR',
      'software startup India remote first hiring contact',
      ...queries
    ];
  }

  // 3. DuckDuckGo search via Puppeteer
  for (const q of queries) {
    const ddgResults = await searchDuckDuckGo(q, maxResultsPerQuery);
    for (const { url, title } of ddgResults) {
      if (!seen.has(url)) {
        seen.add(url);
        results.push({
          url,
          companyName: deriveCompanyName(title, url),
          resultTitle: (title || url).substring(0, 255),
          city: location || null,
        });
      }
    }
    await delay(scrapeDelay);
  }

  const seedCount = seeds.length;
  console.log(`  Found ${results.length} companies (${seedCount} seed, ${results.length - seedCount} from DuckDuckGo${location ? ` for "${location}"` : ''})`);
  return results;
}

module.exports = {
  findCompanyWebsites,
  searchDuckDuckGo,
  extractDomain,
  deriveCompanyName,
  buildLocationQueries,
  INDIA_CITIES,
  SEARCH_QUERIES: DDG_QUERIES,
  DEFAULT_MAX_RESULTS_PER_QUERY: 8
};
